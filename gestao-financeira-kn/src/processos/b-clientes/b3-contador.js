// PROCESSO B — CLIENTES · ETAPA B3 — CONTADOR E ALERTA
// O cronômetro mostra há quanto tempo foi a última CONFIRMAÇÃO de pagamento do cliente.
// Ele ZERA NO CLIQUE EM "CONFIRMAR" (decisão do contratante em 31/12/2026): não importa a data
// que está no comprovante. Um Pix feito ontem e confirmado agora deixa o cronômetro em zero.
//
//   - cada pagamento confirmado zera o cronômetro (lançado à mão já confirmado também)
//   - negar ou reabrir o mais novo volta a conta para a confirmação anterior
//   - cliente sem nenhum pagamento confirmado: conta desde o cadastro
//
// O alerta acende quando o cronômetro passa do limite de dias (o da ficha ou o geral dos Ajustes)
// e ainda há saldo em aberto.
//
// Vencimento é opcional e olha a DATA DO PAGAMENTO, não a da confirmação. Quando a ficha tem dia de vencimento:
//   - "vence hoje" no próprio dia, se ainda não houve pagamento para ele
//   - "em atraso" a partir do dia seguinte, se não houve pagamento confirmado com data desde
//     10 dias antes do vencimento (pagamento adiantado até 10 dias vale para aquele vencimento)
//
// Esta etapa não lança erros.
//
// PARA MUDAR A REGRA DO CRONÔMETRO, DO ALERTA OU DO ATRASO: é só aqui.

import { decorrido, dataLocalDe, ultimoVencimento, proximoVencimento, somarDias, diasEntre } from '../../base/datas.js';
import { saldoDe } from './b2-saldo.js';

export const ANTECIPACAO_DIAS = 10;

export function situacaoDoCliente(cliente, ajustes, agora) {
  const saldo = saldoDe(cliente);
  const hoje = dataLocalDe(agora);
  const semPagamento = !cliente.ultima_confirmacao_em;
  const desde = cliente.ultima_confirmacao_em || cliente.criado_em;
  const tempo = decorrido(desde, agora) || { dias: 0, horas: 0, minutos: 0, total_minutos: 0 };
  const limite = cliente.alerta_dias || ajustes.alerta_dias || 30;
  const devendo = saldo.em_aberto_centavos > 0;

  let vencimento = null;
  if (cliente.dia_vencimento) {
    const ultimo = ultimoVencimento(cliente.dia_vencimento, hoje);
    const proximo = proximoVencimento(cliente.dia_vencimento, hoje);
    const janela = somarDias(ultimo, -ANTECIPACAO_DIAS);
    const dataUltimoPgto = cliente.ultimo_pagamento_em ? dataLocalDe(cliente.ultimo_pagamento_em) : null;
    const cadastradoDepois = dataLocalDe(cliente.criado_em) > ultimo; // cliente novo: o primeiro vencimento ainda não chegou
    const semPagamentoParaEle = devendo && !cadastradoDepois && (!dataUltimoPgto || dataUltimoPgto < janela);
    const venceHoje = semPagamentoParaEle && ultimo === hoje;
    const emAtraso = semPagamentoParaEle && ultimo < hoje;
    vencimento = {
      dia: cliente.dia_vencimento, ultimo, proximo,
      dias_para_proximo: diasEntre(hoje, proximo),
      vence_hoje: venceHoje,
      em_atraso: emAtraso,
      dias_de_atraso: emAtraso ? diasEntre(ultimo, hoje) : 0,
    };
  }

  return {
    saldo,
    contador: { desde, sem_pagamento: semPagamento, ...tempo },
    limite_dias: limite,
    alerta: devendo && tempo.dias >= limite,
    vencimento,
  };
}
