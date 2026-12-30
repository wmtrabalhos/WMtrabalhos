// PROCESSO A — RECEBIMENTO · ETAPA A6 — HIPÓTESE
// Cria o lançamento em AMARELO (a confirmar). Enquanto está amarelo ele não entra no balanço,
// não abate o saldo do cliente e não mexe no contador.
// Também é aqui que o pagamento repetido é barrado: o mesmo código de transação nunca vira dois lançamentos.
//
// Entra: leitura (A3) + avisos (A4) + sugestão de cliente (A5) + arquivo (A2)
// Sai:   { lancamento, duplicado }
// Erros desta etapa: A6-01 (lançamento não encontrado)

import { Falha, falha } from '../../erros.js';
import { novoId, registrarHistorico } from '../../base/comum.js';
import { normalizarNome } from '../../base/texto.js';
import { TEXTOS } from './a4-conferencia.js';
import { ligarArquivoAoLancamento } from './a2-arquivo.js';
import { recalcularSaldo } from '../b-clientes/b2-saldo.js';

export const ESTADOS = { amarelo: 'A confirmar', verde: 'Confirmado', vermelho: 'Negado' };

export async function obterLancamento(amb, id) {
  const l = await amb.gaveta.ler('lancamentos', id);
  if (!l) falha('A6-01', id);
  return l;
}

async function acharPeloCodigo(amb, id_transacao) {
  if (!id_transacao) return null;
  const achados = await amb.gaveta.listar('lancamentos', { id_transacao });
  return achados[0] || null;
}

async function anexarAoExistente(amb, existente, arquivo, origem) {
  if (arquivo && !existente.arquivo_ids.includes(arquivo.id)) {
    existente.arquivo_ids.push(arquivo.id);
    await amb.gaveta.gravar('lancamentos', existente);
    await ligarArquivoAoLancamento(amb, arquivo.id, existente.id);
  }
  await registrarHistorico(amb, {
    acao: 'comprovante_repetido', alvo_tipo: 'lancamento', alvo_id: existente.id,
    detalhes: { origem, arquivo_id: arquivo ? arquivo.id : null },
  });
  return { lancamento: existente, duplicado: true };
}

export async function criarHipotese(amb, { leitura, conferencia, vinculo, arquivo, origem, remetente, origem_ref, legenda, leitura_falhou }) {
  // 1) mesmo código de transação = mesmo pagamento
  const existente = await acharPeloCodigo(amb, leitura.id_transacao);
  if (existente) return anexarAoExistente(amb, existente, arquivo, origem);

  const avisos = [...(conferencia ? conferencia.avisos : [])];
  if (leitura_falhou) avisos.unshift({ codigo: 'leitura_falhou', nivel: 'atencao', texto: `${TEXTOS.leitura_falhou} (erro ${leitura_falhou})` });

  // 2) sem código: mesmo valor, data e pagador já lançados = possível repetição (só avisa)
  if (leitura.valor_centavos && leitura.data_local && leitura.mes) {
    const doMes = await amb.gaveta.listar('lancamentos', { mes: leitura.mes });
    const pag = normalizarNome(leitura.pagador.nome);
    const parecido = doMes.find((l) => l.estado !== 'vermelho' && l.valor_centavos === leitura.valor_centavos &&
      l.data_local === leitura.data_local && normalizarNome(l.pagador && l.pagador.nome) === pag &&
      (!l.id_transacao || !leitura.id_transacao));
    if (parecido) avisos.push({ codigo: 'possivel_duplicado', nivel: 'atencao', texto: TEXTOS.possivel_duplicado, parecido_com: parecido.id });
  }

  const agora = amb.agora();
  const lancamento = {
    id: novoId('lan', agora),
    criado_em: agora.toISOString(),
    estado: 'amarelo',
    origem,                       // 'painel' | 'whatsapp' | 'manual' | 'conversa' (só na fase de teste)
    origem_ref: origem_ref || null,
    remetente: remetente || null,
    legenda: legenda || null,
    tipo: leitura.tipo,
    situacao: leitura.situacao,
    valor_centavos: leitura.valor_centavos,
    data_local: leitura.data_local,
    hora_local: leitura.hora_local,
    pago_em: leitura.pago_em,
    mes: leitura.mes,
    recebedor: leitura.recebedor,
    pagador: leitura.pagador,
    id_transacao: leitura.id_transacao,
    banco_pelo_codigo: conferencia ? conferencia.banco_pelo_codigo : null,
    observacao: leitura.observacao,
    confianca: leitura.confianca,
    avisos,
    cliente_id: vinculo ? vinculo.cliente_id : null,
    vinculo: vinculo ? vinculo.como : null,
    arquivo_ids: arquivo ? [arquivo.id] : [],
    decisao: null,
  };

  try {
    await amb.gaveta.gravar('lancamentos', lancamento);
  } catch (e) {
    // dois avisos do mesmo pagamento chegaram ao mesmo tempo: o banco barrou o segundo
    if (e instanceof Falha && e.codigo === 'Z1-02') {
      const outro = await acharPeloCodigo(amb, leitura.id_transacao);
      if (outro) return anexarAoExistente(amb, outro, arquivo, origem);
    }
    throw e;
  }
  if (arquivo) await ligarArquivoAoLancamento(amb, arquivo.id, lancamento.id);
  await registrarHistorico(amb, {
    acao: 'entrou_a_confirmar', alvo_tipo: 'lancamento', alvo_id: lancamento.id,
    detalhes: { origem, valor_centavos: lancamento.valor_centavos, cliente_id: lancamento.cliente_id },
  });
  if (lancamento.cliente_id) await recalcularSaldo(amb, lancamento.cliente_id);
  return { lancamento, duplicado: false };
}

// Lista para as telas, com filtros simples.
export async function listarLancamentos(amb, { estado, mes, cliente_id, limite } = {}) {
  const filtro = {};
  if (estado) filtro.estado = estado;
  if (mes) filtro.mes = mes;
  if (cliente_id) filtro.cliente_id = cliente_id;
  return amb.gaveta.listar('lancamentos', filtro, { limite: limite || 300 });
}
