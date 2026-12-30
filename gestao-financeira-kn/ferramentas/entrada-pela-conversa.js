// FERRAMENTA — entrada pela conversa (só para a fase de teste, na versão que abre direto no Claude).
// Enquanto o WhatsApp não está ligado, o comprovante que a pessoa manda na conversa com o Claude
// faz o papel do WhatsApp: passa pelas MESMAS etapas (A2 arquivo → A4 conferência → A5 vínculo →
// A6 hipótese) e entra em AMARELO no painel dela, para ela confirmar ou negar.
// A etapa A3 (leitura) é feita pelo Claude na própria conversa e chega aqui pronta, em um arquivo
// JSON com os campos do ESQUEMA de src/processos/a-recebimento/a3-leitura.js.
//
// Este programa não fala com a página. Ele recebe os dados que já estão guardados no artefato,
// roda as etapas e devolve a lista do que precisa ser gravado lá.
//
// Uso:
//   node ferramentas/entrada-pela-conversa.js --imagem <arquivo> --leitura <leitura.json> --saida <pasta>
//        [--estado <estado.json>] [--ajustes <campos.json>] [--legenda "texto"]
//
//   estado.json   o que já está guardado: { "<coleção>": [ { "data": {...}, "version": n }, ... ] }
//   campos.json   campos dos Ajustes a gravar antes (ex.: a conta favorecida), no formato da etapa D2
//   Sai em <pasta>/gravacoes.json:
//     ops       gravações para o banco do artefato (caminho "gfkn_<coleção>/<nome>")
//     arquivo   o arquivo a guardar e o caminho do ponteiro dele ("gfkn_blobs/<nome>")
//     resumo    como o lançamento entrou (estado, avisos, cliente sugerido, repetido ou não)
//
// CUIDADO: a imagem, a leitura e a saída têm dados pessoais. Ficam fora do repositório.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { criarGavetaMemoria } from '../src/base/gaveta-memoria.js';
import { receberComprovante } from '../src/processos/a-recebimento/fluxo.js';
import { gravarAjustes } from '../src/processos/d-acesso/d2-ajustes.js';
import { nomeSeguro } from '../versao-de-teste/gaveta-espelhada.js';

const PREFIXO = 'gfkn_';
export const QUEM = 'Você';

export async function lancarPelaConversa({ bytes, nome, leitura, estado = {}, ajustes = null, legenda = null, agora = () => new Date() }) {
  const memoria = criarGavetaMemoria();
  const versoes = new Map();
  for (const [colecao, docs] of Object.entries(estado)) {
    for (const d of docs || []) {
      if (!d || !d.data || d.data.id === undefined) continue;
      await memoria.gravar(colecao, d.data);
      if (d.version) versoes.set(colecao + '/' + d.data.id, d.version);
    }
  }

  // Anota tudo o que as etapas gravarem, para repetir depois no banco do artefato.
  const tocados = new Map();
  const blobs = new Map();
  const marcar = (colecao, id, apagado) => tocados.set(colecao + '/' + id, { colecao, id: String(id), apagado: !!apagado });
  const gaveta = {
    ...memoria,
    async criar(colecao, doc) { const criou = await memoria.criar(colecao, doc); if (criou) marcar(colecao, doc.id); return criou; },
    async gravar(colecao, doc) { await memoria.gravar(colecao, doc); marcar(colecao, doc.id); },
    async apagar(colecao, id) { await memoria.apagar(colecao, id); marcar(colecao, id, true); },
    async gravarBlob(id, dados) { await memoria.gravarBlob(id, dados); blobs.set(String(id), dados); },
    async apagarBlob(id) { await memoria.apagarBlob(id); blobs.delete(String(id)); },
  };
  const amb = {
    gaveta,
    leitor: { nome: 'claude-na-conversa', async ler() { return leitura; } },
    agora,
    config: {},
    quem: QUEM,
    depois: (promessa) => { Promise.resolve(promessa).catch(() => {}); },
  };

  // Ajuste feito pelo Claude a pedido da pessoa: o histórico diz quem foi.
  if (ajustes) await gravarAjustes({ ...amb, quem: 'Claude (na conversa)' }, ajustes);
  const r = await receberComprovante(amb, { bytes, nome, origem: 'conversa', remetente: QUEM, legenda });

  const ops = [];
  for (const { colecao, id, apagado } of tocados.values()) {
    const path = PREFIXO + colecao + '/' + nomeSeguro(id);
    const versao = versoes.get(colecao + '/' + id);
    if (apagado) { if (versao) ops.push({ op: 'delete', path, ifVersion: versao }); continue; }
    ops.push({ op: 'set', path, data: await memoria.ler(colecao, id), ...(versao ? { ifVersion: versao } : {}) });
  }

  let arquivo = null;
  for (const [id, dados] of blobs) {
    const ficha = await memoria.ler('arquivos', id);
    arquivo = { id, tipo: ficha ? ficha.tipo : null, bytes: dados.length, ponteiro: PREFIXO + 'blobs/' + nomeSeguro(id) };
  }

  const l = r.lancamento || null;
  const cliente = l && l.cliente_id ? await memoria.ler('clientes', l.cliente_id) : null;
  return {
    ops,
    arquivo,
    resumo: {
      repetido: !!r.duplicado,
      descartado: !!r.descartado,
      lancamento_id: l ? l.id : null,
      estado: l ? l.estado : null,
      valor_centavos: l ? l.valor_centavos : null,
      data: l ? l.data_local : null,
      avisos: l ? (l.avisos || []).map((a) => `[${a.nivel}] ${a.texto}`) : [],
      cliente_sugerido: cliente ? cliente.nome : null,
    },
  };
}

// O ponteiro que liga o arquivo guardado no artefato ao arquivo da ferramenta (mesmo formato de gaveta-espelhada.js).
export function ponteiroDoArquivo(arquivo, idNoArtefato) {
  return { op: 'set', path: arquivo.ponteiro, data: { id: arquivo.id, arquivo: idNoArtefato, tipo: arquivo.tipo, bytes: arquivo.bytes } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values: v } = parseArgs({ options: {
    imagem: { type: 'string' }, leitura: { type: 'string' }, saida: { type: 'string' },
    estado: { type: 'string' }, ajustes: { type: 'string' }, legenda: { type: 'string' },
  } });
  if (!v.imagem || !v.leitura || !v.saida) {
    console.error('Uso: node ferramentas/entrada-pela-conversa.js --imagem <arquivo> --leitura <leitura.json> --saida <pasta> [--estado <estado.json>] [--ajustes <campos.json>] [--legenda "texto"]');
    process.exit(2);
  }
  const json = async (caminho) => JSON.parse(await readFile(caminho, 'utf8'));
  const resultado = await lancarPelaConversa({
    bytes: new Uint8Array(await readFile(v.imagem)),
    nome: basename(v.imagem),
    leitura: await json(v.leitura),
    estado: v.estado ? await json(v.estado) : {},
    ajustes: v.ajustes ? await json(v.ajustes) : null,
    legenda: v.legenda || null,
  });
  await mkdir(v.saida, { recursive: true });
  await writeFile(join(v.saida, 'gravacoes.json'), JSON.stringify(resultado, null, 2));
  const r = resultado.resumo;
  console.log(r.repetido ? 'Esse comprovante já tinha sido lançado. Nada foi duplicado.' : `Entrou ${r.estado} · ${r.avisos.length} aviso(s) · cliente sugerido: ${r.cliente_sugerido ? 'sim' : 'não'}`);
  for (const a of r.avisos) console.log('  ' + a);
  console.log(`${resultado.ops.length} gravação(ões): ` + resultado.ops.map((o) => o.path.split('/')[0]).join(', '));
  if (resultado.arquivo) console.log('Arquivo a guardar no artefato; depois gravar o ponteiro em ' + resultado.arquivo.ponteiro.split('/')[0]);
}
