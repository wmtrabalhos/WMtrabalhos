// PROCESSO A — RECEBIMENTO · ETAPA A7 — DECISÃO
// A dona do escritório decide cada lançamento:
//   amarelo --confirmar--> verde      (entra no balanço, abate o saldo, zera o contador)
//   amarelo --negar------> vermelho   (não conta em nada, continua visível)
//   verde/vermelho --reabrir--> amarelo   (se havia recibo emitido, ele fica anulado — etapa A8)
// Sair da tela sem escolher não muda nada: continua amarelo.
// Corrigir valor, data ou cliente só é possível enquanto está amarelo.
//
// Erros desta etapa: A7-02 (sem cliente), A7-03 (sem valor), A7-04 (sem data),
//                    A7-05 (já decidido), A7-06 (nada a reabrir), A7-07 (correção inválida)

import { falha } from '../../erros.js';
import { registrarHistorico } from '../../base/comum.js';
import { lerValor } from '../../base/dinheiro.js';
import { dataValida, horaValida, instanteDe, mesDe } from '../../base/datas.js';
import { limpar } from '../../base/texto.js';
import { obterLancamento } from './a6-hipotese.js';
import { conferir } from './a4-conferencia.js';
import { TIPOS } from './a3-leitura.js';
import { acrescentarPagador } from './a5-vinculo.js';
import { recalcularSaldo } from '../b-clientes/b2-saldo.js';
import { lerAjustes } from '../d-acesso/d2-ajustes.js';

async function clienteOuFalha(amb, id) {
  const c = id ? await amb.gaveta.ler('clientes', id) : null;
  if (!c) falha('A7-02', id);
  return c;
}

export async function confirmar(amb, id, { cliente_id, lembrar_pagador } = {}) {
  const l = await obterLancamento(amb, id);
  if (l.estado !== 'amarelo') falha('A7-05', l.estado);
  const clienteAntes = l.cliente_id;
  if (cliente_id) l.cliente_id = cliente_id;
  const cliente = await clienteOuFalha(amb, l.cliente_id);
  if (!l.valor_centavos || l.valor_centavos <= 0) falha('A7-03');
  if (!l.data_local || !l.pago_em) falha('A7-04');

  const agora = amb.agora().toISOString();
  l.estado = 'verde';
  l.decisao = { tipo: 'confirmado', por: amb.quem, em: agora, motivo: null };
  if (clienteAntes !== l.cliente_id) l.vinculo = 'manual';
  await amb.gaveta.gravar('lancamentos', l);

  // Lembra o pagador quando ele não é o próprio cliente.
  if (lembrar_pagador !== false && acrescentarPagador(cliente, l.pagador)) {
    cliente.atualizado_em = agora;
    await amb.gaveta.gravar('clientes', cliente);
  }
  await registrarHistorico(amb, { acao: 'confirmou', alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { cliente_id: l.cliente_id, valor_centavos: l.valor_centavos } });
  await recalcularSaldo(amb, l.cliente_id);
  if (clienteAntes && clienteAntes !== l.cliente_id) await recalcularSaldo(amb, clienteAntes);
  return l;
}

export async function negar(amb, id, { motivo } = {}) {
  const l = await obterLancamento(amb, id);
  if (l.estado !== 'amarelo') falha('A7-05', l.estado);
  l.estado = 'vermelho';
  l.decisao = { tipo: 'negado', por: amb.quem, em: amb.agora().toISOString(), motivo: limpar(motivo, 300) };
  await amb.gaveta.gravar('lancamentos', l);
  await registrarHistorico(amb, { acao: 'negou', alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { motivo: l.decisao.motivo } });
  if (l.cliente_id) await recalcularSaldo(amb, l.cliente_id);
  return l;
}

export async function reabrir(amb, id) {
  const l = await obterLancamento(amb, id);
  if (l.estado === 'amarelo') falha('A7-06');
  const antes = l.estado;
  const agora = amb.agora().toISOString();
  l.estado = 'amarelo';
  l.decisao = null;
  const anulouRecibo = !!(l.recibo && !l.recibo.anulado_em);
  if (anulouRecibo) l.recibo = { ...l.recibo, anulado_em: agora };
  await amb.gaveta.gravar('lancamentos', l);
  await registrarHistorico(amb, { acao: 'reabriu', alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { estava: antes, ...(anulouRecibo ? { recibo_anulado: l.recibo.numero } : {}) } });
  if (l.cliente_id) await recalcularSaldo(amb, l.cliente_id);
  return l;
}

// Corrige o que a leitura errou ou deixou em branco. Só em amarelo.
export async function corrigir(amb, id, campos = {}) {
  const l = await obterLancamento(amb, id);
  if (l.estado !== 'amarelo') falha('A7-05', l.estado);
  const antes = { valor_centavos: l.valor_centavos, data_local: l.data_local, hora_local: l.hora_local, cliente_id: l.cliente_id, tipo: l.tipo, observacao: l.observacao };
  const clienteAntes = l.cliente_id;

  if ('valor' in campos) {
    const v = lerValor(campos.valor);
    if (v === null || v <= 0) falha('A7-07', 'valor');
    l.valor_centavos = v;
  }
  if ('data' in campos) {
    if (!dataValida(campos.data)) falha('A7-07', 'data');
    l.data_local = campos.data;
  }
  if ('hora' in campos) {
    if (campos.hora && !horaValida(campos.hora)) falha('A7-07', 'hora');
    l.hora_local = campos.hora ? (campos.hora.length === 5 ? campos.hora + ':00' : campos.hora) : null;
  }
  if ('tipo' in campos) {
    if (!TIPOS.includes(campos.tipo)) falha('A7-07', 'tipo');
    l.tipo = campos.tipo;
  }
  if ('observacao' in campos) l.observacao = limpar(campos.observacao, 300);
  if ('cliente_id' in campos) {
    if (campos.cliente_id) await clienteOuFalha(amb, campos.cliente_id);
    l.cliente_id = campos.cliente_id || null;
    l.vinculo = l.cliente_id ? 'manual' : null;
  }
  l.pago_em = l.data_local ? instanteDe(l.data_local, l.hora_local) : null;
  l.mes = mesDe(l.data_local);

  // Refaz a conferência com os dados corrigidos; avisos que não dependem dela são mantidos.
  const ajustes = await lerAjustes(amb);
  const manter = l.avisos.filter((a) => ['leitura_falhou', 'possivel_duplicado', 'nao_parece_comprovante'].includes(a.codigo) &&
    !(a.codigo === 'leitura_falhou' && l.valor_centavos && l.data_local));
  const nova = conferir({ ...l, eh_comprovante: true, confianca: 'alta', duvida: null }, ajustes, amb.agora());
  l.avisos = [...manter, ...nova.avisos];

  await amb.gaveta.gravar('lancamentos', l);
  const depois = { valor_centavos: l.valor_centavos, data_local: l.data_local, hora_local: l.hora_local, cliente_id: l.cliente_id, tipo: l.tipo, observacao: l.observacao };
  await registrarHistorico(amb, { acao: 'corrigiu', alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { antes, depois } });
  if (l.cliente_id) await recalcularSaldo(amb, l.cliente_id);
  if (clienteAntes && clienteAntes !== l.cliente_id) await recalcularSaldo(amb, clienteAntes);
  return l;
}
