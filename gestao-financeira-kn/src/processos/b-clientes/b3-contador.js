// PROCESSO B — CLIENTES · ETAPA B3 — CONTADOR E ALERTA
// O contador mostra há quanto tempo o cliente fez o último pagamento CONFIRMADO.
// Ele conta a partir da DATA E HORA DO PAGAMENTO (a que está no comprovante), não do
// momento do clique em "Confirmar": se o cliente pagou ontem e a confirmação foi hoje,
// o contador já nasce com um dia. Um pagamento novo confirmado reinicia a contagem.
//
//   - pagamento com horário (Pix, comprovante): dias, horas e minutos
//   - pagamento só com a data (lançado à mão sem hora): dias inteiros ("hoje", "há 2 dias")
//   - cliente sem nenhum pagamento: conta desde o cadastro
//
// O alerta acende quando o contador passa do limite de dias (o da ficha ou o geral dos Ajustes)
// e ainda há saldo em aberto.
//
// Vencimento é opcional. Quando a ficha tem dia de vencimento:
//   - "vence hoje" no próprio dia, se ainda não houve pagamento para ele
//   - "em atraso" a partir do dia seguinte, se não houve pagamento confirmado desde
//     10 dias antes do vencimento (pagamento adiantado até 10 dias vale para aquele vencimento)
//
// Esta etapa não lança erros.
//
// PARA MUDAR A REGRA DO CONTADOR, DO ALERTA OU DO ATRASO: é só aqui.

import { decorrido, dataLocalDe, ultimoVencimento, proximoVencimento, somarDias, diasEntre } from '../../base/datas.js';
import { saldoDe } from './b2-saldo.js';

export const ANTECIPACAO_DIAS = 10;

export function situacaoDoCliente(cliente, ajustes, agora) {
  const saldo = saldoDe(cliente);
  const hoje = dataLocalDe(agora);
  const semPagamento = !cliente.ultimo_pagamento_em;
  const desde = cliente.ultimo_pagamento_em || cliente.criado_em;
  const soData = !semPagamento && !!cliente.ultimo_pagamento_so_data;

  let tempo = decorrido(desde, agora) || { dias: 0, horas: 0, minutos: 0, total_minutos: 0 };
  if (soData) {
    const dias = Math.max(0, diasEntre(dataLocalDe(desde), hoje));
    tempo = { dias, horas: 0, minutos: 0, total_minutos: dias * 24 * 60 };
  }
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
    contador: { desde, sem_pagamento: semPagamento, so_data: soData, ...tempo },
    limite_dias: limite,
    alerta: devendo && tempo.dias >= limite,
    vencimento,
  };
}
