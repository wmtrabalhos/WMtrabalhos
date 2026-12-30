// PROCESSO A — RECEBIMENTO · ETAPA A1 — ENTRADA PELO PAINEL
// Duas portas:
//   1) "Enviar comprovante": foto ou PDF escolhido na tela  -> segue para o fio do processo (fluxo.js)
//   2) "Lançar à mão": pagamento em dinheiro ou sem comprovante, digitado pela dona
//      Pode entrar já confirmado (verde), porque foi ela mesma quem digitou.
//
// Erros desta etapa: A1-01 (sem arquivo), A1-02 (lançamento manual sem valor ou data)

import { falha } from '../../erros.js';
import { lerValor } from '../../base/dinheiro.js';
import { dataValida, horaValida, instanteDe, mesDe } from '../../base/datas.js';
import { limpar } from '../../base/texto.js';
import { TIPOS, leituraEmBranco } from './a3-leitura.js';
import { receberComprovante } from './fluxo.js';
import { criarHipotese } from './a6-hipotese.js';
import { confirmar } from './a7-decisao.js';

export async function entradaPorArquivo(amb, req) {
  let formulario;
  try { formulario = await req.formData(); } catch (_) { falha('A1-01', 'pedido sem formulário'); }
  const arquivo = formulario.get('arquivo');
  if (!arquivo || typeof arquivo === 'string') falha('A1-01');
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  return receberComprovante(amb, {
    bytes, nome: arquivo.name, origem: 'painel', remetente: amb.quem,
    legenda: limpar(formulario.get('legenda'), 300),
  });
}

export async function entradaManual(amb, campos = {}) {
  const valor = lerValor(campos.valor);
  if (!valor || valor <= 0 || !dataValida(campos.data)) falha('A1-02');
  const hora = horaValida(campos.hora) ? (campos.hora.length === 5 ? campos.hora + ':00' : campos.hora) : null;
  const leitura = {
    ...leituraEmBranco(),
    tipo: TIPOS.includes(campos.tipo) ? campos.tipo : 'dinheiro',
    situacao: 'efetivado',
    valor_centavos: valor,
    data_local: campos.data,
    hora_local: hora,
    pago_em: instanteDe(campos.data, hora),
    mes: mesDe(campos.data),
    observacao: limpar(campos.observacao, 300),
    confianca: 'alta',
  };
  const vinculo = campos.cliente_id ? { cliente_id: campos.cliente_id, como: 'manual' } : null;
  const r = await criarHipotese(amb, { leitura, conferencia: { avisos: [], banco_pelo_codigo: null }, vinculo, arquivo: null, origem: 'manual', remetente: amb.quem });
  if (campos.ja_confirmado && campos.cliente_id) {
    r.lancamento = await confirmar(amb, r.lancamento.id, { cliente_id: campos.cliente_id, lembrar_pagador: false });
  }
  return r;
}
