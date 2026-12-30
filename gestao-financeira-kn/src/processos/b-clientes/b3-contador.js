// PROCESSO B — CLIENTES · ETAPA B3 — CONTADOR E ALERTA
// O contador mostra há quanto tempo o cliente fez o último pagamento CONFIRMADO
// (dias, horas e minutos). Um pagamento novo confirmado zera o contador.
// O alerta acende quando o contador passa do limite de dias (o da ficha ou o geral dos Ajustes)
// e ainda há saldo em aberto.
//
// Vencimento é opcional. Quando a ficha tem dia de vencimento, o cliente é considerado
// "em atraso" se o último vencimento já passou e não houve pagamento confirmado desde
// 10 dias antes dele (pagamento adiantado até 10 dias vale para aquele vencimento).
//
// Esta etapa não lança erros.
//
// PARA MUDAR A REGRA DO ALERTA OU DO ATRASO: é só aqui.

import { decorrido, dataLocalDe, ultimoVencimento, somarDias, diasEntre } from '../../base/datas.js';
import { saldoDe } from './b2-saldo.js';

export const ANTECIPACAO_DIAS = 10;

export function situacaoDoCliente(cliente, ajustes, agora) {
  const saldo = saldoDe(cliente);
  const semPagamento = !cliente.ultimo_pagamento_em;
  const desde = cliente.ultimo_pagamento_em || cliente.criado_em;
  const tempo = decorrido(desde, agora) || { dias: 0, horas: 0, minutos: 0, total_minutos: 0 };
  const limite = cliente.alerta_dias || ajustes.alerta_dias || 30;
  const devendo = saldo.em_aberto_centavos > 0;

  let vencimento = null;
  if (cliente.dia_vencimento) {
    const hoje = dataLocalDe(agora);
    const ultimo = ultimoVencimento(cliente.dia_vencimento, hoje);
    const janela = somarDias(ultimo, -ANTECIPACAO_DIAS);
    const dataUltimoPgto = cliente.ultimo_pagamento_em ? dataLocalDe(cliente.ultimo_pagamento_em) : null;
    const cadastradoDepois = dataLocalDe(cliente.criado_em) > ultimo; // cliente novo: o primeiro vencimento ainda não chegou
    const emAtraso = devendo && !cadastradoDepois && (!dataUltimoPgto || dataUltimoPgto < janela);
    vencimento = { dia: cliente.dia_vencimento, ultimo, em_atraso: emAtraso, dias_de_atraso: emAtraso ? diasEntre(ultimo, hoje) : 0 };
  }

  return {
    saldo,
    contador: { desde, sem_pagamento: semPagamento, ...tempo },
    limite_dias: limite,
    alerta: devendo && tempo.dias >= limite,
    vencimento,
  };
}
