// VERSÃO DE TESTE — onde os dados ficam.
// Trabalha com a gaveta em memória (a mesma dos testes) e copia cada gravação para o banco do artefato.
// Ao abrir a página, traz de volta o que estava guardado.
//   db      banco de documentos do artefato (pode faltar: aí nada é guardado)
//   assets  guarda de arquivos do artefato  (pode faltar: aí as imagens valem só até fechar a página)

import { Falha } from '../src/erros.js';
import { COLECOES } from '../src/base/colecoes.js';
import { criarGavetaMemoria } from '../src/base/gaveta-memoria.js';
import { tipoPeloConteudo } from '../src/processos/a-recebimento/a2-arquivo.js';

const PREFIXO = 'gfkn_';
const copiar = (o) => JSON.parse(JSON.stringify(o));
const comPrazo = (promessa, ms) => Promise.race([promessa, new Promise((_, falhar) => setTimeout(() => falhar(new Error('prazo')), ms))]);

// O banco do artefato só aceita letras, números e _ - . : @ + no nome do documento.
export function nomeSeguro(id) {
  const s = String(id).replace(/[^A-Za-z0-9_:@+-]/g, (c) => '~' + c.codePointAt(0).toString(16) + '.');
  return s.slice(0, 190) || '~vazio.';
}

export async function criarGavetaEspelhada({ db, assets, aoFalhar }) {
  const memoria = criarGavetaMemoria();
  if (!db) return { ...memoria, tipo: 'memoria', persistente: false, guardaArquivos: false };

  // ---- traz o que já estava guardado (se isto falhar, quem chamou segue sem gravar nada)
  const nomes = Object.keys(COLECOES);
  const fotos = await comPrazo(Promise.all(nomes.map((nome) => db.collection(PREFIXO + nome).limit(1000).get())), 20000);
  nomes.forEach((nome, i) => {
    for (const d of fotos[i].docs) {
      if (!d.exists) continue;
      const doc = copiar(d.data());
      if (doc && doc.id !== undefined) memoria.gravar(nome, doc).catch(() => {});
    }
  });

  // ---- uma gravação por vez em cada documento
  const filas = new Map();
  function naFila(chave, tarefa) {
    const anterior = filas.get(chave) || Promise.resolve();
    const atual = anterior.catch(() => {}).then(tarefa);
    filas.set(chave, atual);
    atual.finally(() => { if (filas.get(chave) === atual) filas.delete(chave); }).catch(() => {});
    return atual;
  }
  const ref = (nome, id) => db.collection(PREFIXO + nome).doc(nomeSeguro(id));
  async function espelhar(nome, id, tarefa) {
    try { await naFila(nome + '/' + id, tarefa); }
    catch (e) {
      if (aoFalhar) aoFalhar(e);
      throw new Falha('Z1-01', 'banco do artefato: ' + ((e && (e.code || e.message)) || 'falha'));
    }
  }
  const refBlob = (id) => db.collection(PREFIXO + 'blobs').doc(nomeSeguro(id));

  return {
    ...memoria,
    tipo: 'artefato',
    persistente: true,
    guardaArquivos: !!assets,

    async criar(nome, doc) {
      const criou = await memoria.criar(nome, doc);
      if (criou) await espelhar(nome, doc.id, () => ref(nome, doc.id).set(copiar(doc)));
      return criou;
    },
    async gravar(nome, doc) {
      await memoria.gravar(nome, doc);
      await espelhar(nome, doc.id, () => ref(nome, doc.id).set(copiar(doc)));
    },
    async apagar(nome, id) {
      await memoria.apagar(nome, id);
      await espelhar(nome, id, () => ref(nome, id).delete());
    },

    // Arquivos: os bytes vão para a guarda de arquivos do artefato; o banco guarda só o ponteiro.
    async gravarBlob(id, bytes) {
      await memoria.gravarBlob(id, bytes);
      if (!assets) return;
      try {
        const tipo = tipoPeloConteudo(new Uint8Array(bytes));
        if (!tipo) return;
        const guardado = await assets.upload(new Blob([bytes], { type: tipo }), { type: tipo });
        await naFila('blobs/' + id, () => refBlob(id).set({ id: String(id), arquivo: guardado.id, tipo, bytes: guardado.sizeBytes }));
      } catch (e) {
        if (aoFalhar) aoFalhar(e); // o lançamento segue; só a imagem deixa de ficar guardada
      }
    },
    async lerBlob(id) {
      const naMemoria = await memoria.lerBlob(id);
      if (naMemoria) return naMemoria;
      try {
        const ponteiro = await refBlob(id).get();
        if (!ponteiro.exists) return null;
        const resposta = await fetch('/_blob/' + ponteiro.data().arquivo);
        if (!resposta.ok) return null;
        const bytes = new Uint8Array(await resposta.arrayBuffer());
        await memoria.gravarBlob(id, bytes);
        return bytes;
      } catch (_) { return null; }
    },
    async apagarBlob(id) {
      await memoria.apagarBlob(id);
      try {
        const ponteiro = await refBlob(id).get();
        if (ponteiro.exists) {
          if (assets) await assets.delete(ponteiro.data().arquivo);
          await naFila('blobs/' + id, () => refBlob(id).delete());
        }
      } catch (_) { /* sobra um arquivo sem uso; não atrapalha */ }
    },
  };
}
