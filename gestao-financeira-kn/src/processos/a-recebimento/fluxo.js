// PROCESSO A — RECEBIMENTO · O FIO DO PROCESSO
// Liga as etapas na ordem. É o melhor lugar para entender o caminho de um comprovante:
//
//   A1 Entrada ─► A2 Arquivo ─► A3 Leitura ─► A4 Conferência ─► A5 Vínculo ─► A6 Hipótese (amarelo)
//                                                                              │
//                                                        A7 Decisão ◄──────────┘ (a dona confirma ou nega)
//
// Regra de ouro: um comprovante recebido nunca se perde. Se a leitura falhar, ele entra
// em amarelo mesmo assim, com o aviso "preencha à mão" e o código do erro.

import { registrarOcorrencia } from '../../erros.js';
import { registrarHistorico } from '../../base/comum.js';
import { dataLocalDe, instanteDe, mesDe } from '../../base/datas.js';
import { guardarArquivo, lerArquivo, apagarArquivo } from './a2-arquivo.js';
import { lerComprovante, leituraEmBranco } from './a3-leitura.js';
import { conferir } from './a4-conferencia.js';
import { sugerirCliente } from './a5-vinculo.js';
import { criarHipotese, obterLancamento } from './a6-hipotese.js';
import { lerAjustes } from '../d-acesso/d2-ajustes.js';
import { recalcularSaldo } from '../b-clientes/b2-saldo.js';

// Comprovante em arquivo (foto ou PDF), vindo do painel ou do WhatsApp.
// descartarSeNaoForComprovante: no WhatsApp, o que não for comprovante é ignorado sem virar lançamento.
export async function receberComprovante(amb, { bytes, nome, origem, remetente, origem_ref, legenda, descartarSeNaoForComprovante }) {
  // A2
  const arquivo = await guardarArquivo(amb, { bytes, nome });
  if (arquivo.repetido && arquivo.lancamento_id) {
    const existente = await amb.gaveta.ler('lancamentos', arquivo.lancamento_id);
    if (existente) {
      await registrarHistorico(amb, { acao: 'comprovante_repetido', alvo_tipo: 'lancamento', alvo_id: existente.id, detalhes: { origem, arquivo_id: arquivo.id } });
      return { lancamento: existente, duplicado: true };
    }
  }
  // A3
  const r = await lerComprovante(amb, { arquivo: { bytes, tipo: arquivo.tipo }, legenda });
  let leitura = r.ok ? r.leitura : leituraEmBranco();
  if (!r.ok) await registrarOcorrencia(amb, r.erro, `leitura do arquivo ${arquivo.id}`);
  if (r.ok && !leitura.eh_comprovante && descartarSeNaoForComprovante) {
    await apagarArquivo(amb, arquivo.id);
    return { descartado: true, motivo: 'nao_e_comprovante' };
  }
  return concluir(amb, { leitura, arquivo, origem, remetente, origem_ref, legenda, leitura_falhou: r.ok ? null : r.codigo });
}

// Nota de texto vinda do WhatsApp (ex.: "dinheiro 500 Maria Silva").
export async function receberNota(amb, { texto, origem, remetente, origem_ref }) {
  const r = await lerComprovante(amb, { texto });
  if (!r.ok) {
    await registrarOcorrencia(amb, r.erro, 'leitura de nota de texto');
    return { descartado: true, motivo: 'leitura_falhou', codigo: r.codigo };
  }
  if (!r.leitura.eh_comprovante) return { descartado: true, motivo: 'nao_e_comprovante' };
  const leitura = r.leitura;
  // nota sem data: vale o dia em que chegou
  if (!leitura.data_local) {
    leitura.data_local = dataLocalDe(amb.agora());
    leitura.pago_em = amb.agora().toISOString();
    leitura.mes = mesDe(leitura.data_local);
  }
  return concluir(amb, { leitura, arquivo: null, origem, remetente, origem_ref, legenda: texto });
}

async function concluir(amb, { leitura, arquivo, origem, remetente, origem_ref, legenda, leitura_falhou }) {
  const ajustes = await lerAjustes(amb);
  const conferencia = leitura_falhou ? { avisos: [], banco_pelo_codigo: null } : conferir(leitura, ajustes, amb.agora()); // A4
  const vinculo = leitura_falhou ? null : await sugerirCliente(amb, leitura, legenda);                                   // A5
  return criarHipotese(amb, { leitura, conferencia, vinculo, arquivo, origem, remetente, origem_ref, legenda, leitura_falhou }); // A6
}

// "Tentar ler de novo": refaz A3, A4 e A5 de um lançamento amarelo que tem arquivo.
export async function relerComprovante(amb, lancamentoId) {
  const l = await obterLancamento(amb, lancamentoId);
  if (l.estado !== 'amarelo' || !l.arquivo_ids.length) return { lancamento: l, relido: false };
  const { ficha, bytes } = await lerArquivo(amb, l.arquivo_ids[0]);
  const r = await lerComprovante(amb, { arquivo: { bytes, tipo: ficha.tipo }, legenda: l.legenda });
  if (!r.ok) {
    await registrarOcorrencia(amb, r.erro, `releitura do lançamento ${l.id}`);
    throw r.erro;
  }
  const leitura = r.leitura;
  const ajustes = await lerAjustes(amb);
  const conferencia = conferir(leitura, ajustes, amb.agora());
  const clienteAntes = l.cliente_id;
  if (!l.cliente_id) {
    const v = await sugerirCliente(amb, leitura, l.legenda);
    if (v) { l.cliente_id = v.cliente_id; l.vinculo = v.como; }
  }
  Object.assign(l, {
    tipo: leitura.tipo, situacao: leitura.situacao, valor_centavos: leitura.valor_centavos,
    data_local: leitura.data_local, hora_local: leitura.hora_local,
    pago_em: leitura.data_local ? instanteDe(leitura.data_local, leitura.hora_local) : null, mes: leitura.mes,
    recebedor: leitura.recebedor, pagador: leitura.pagador,
    observacao: leitura.observacao, confianca: leitura.confianca,
    avisos: conferencia.avisos, banco_pelo_codigo: conferencia.banco_pelo_codigo,
  });
  // o código de transação só é gravado se não pertencer a outro lançamento
  if (leitura.id_transacao) {
    const outros = await amb.gaveta.listar('lancamentos', { id_transacao: leitura.id_transacao });
    if (outros.some((o) => o.id !== l.id)) {
      l.avisos.push({ codigo: 'possivel_duplicado', nivel: 'grave', texto: 'Este comprovante tem o mesmo código de transação de outro lançamento. É o mesmo pagamento.', parecido_com: outros[0].id });
    } else l.id_transacao = leitura.id_transacao;
  }
  await amb.gaveta.gravar('lancamentos', l);
  await registrarHistorico(amb, { acao: 'releu', alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { valor_centavos: l.valor_centavos } });
  if (l.cliente_id) await recalcularSaldo(amb, l.cliente_id);
  if (clienteAntes && clienteAntes !== l.cliente_id) await recalcularSaldo(amb, clienteAntes);
  return { lancamento: l, relido: true };
}
