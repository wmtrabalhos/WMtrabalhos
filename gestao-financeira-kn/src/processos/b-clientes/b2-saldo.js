// PROCESSO B — CLIENTES · ETAPA B2 — SALDO
// Soma os pagamentos do cliente e guarda o resultado na ficha:
//   pago        = soma dos lançamentos VERDES
//   a confirmar = soma dos lançamentos AMARELOS (não abate o saldo)
//   em aberto   = valor combinado - pago (nunca negativo)
// Guarda também quando foi o último pagamento confirmado e se ele tinha horário
// (pagamento lançado só com a data não tem hora; o contador da etapa B3 conta em dias inteiros).
// É chamada sempre que um lançamento do cliente muda. Pode ser rodada de novo a qualquer
// momento: o resultado sai sempre dos lançamentos, nunca de uma conta "de cabeça".
//
// Esta etapa não lança erros (cliente inexistente é ignorado).

export async function recalcularSaldo(amb, cliente_id) {
  const cliente = await amb.gaveta.ler('clientes', cliente_id);
  if (!cliente) return null;
  const lancs = await amb.gaveta.listar('lancamentos', { cliente_id });
  let pago = 0, aConfirmar = 0, qtd = 0, ultimo = null, ultimoSoData = false;
  for (const l of lancs) {
    if (l.estado === 'verde') {
      pago += l.valor_centavos || 0;
      qtd += 1;
      if (l.pago_em && (!ultimo || l.pago_em > ultimo)) { ultimo = l.pago_em; ultimoSoData = !l.hora_local; }
    } else if (l.estado === 'amarelo') {
      aConfirmar += l.valor_centavos || 0;
    }
  }
  cliente.total_pago_centavos = pago;
  cliente.a_confirmar_centavos = aConfirmar;
  cliente.qtd_pagamentos = qtd;
  cliente.ultimo_pagamento_em = ultimo;
  cliente.ultimo_pagamento_so_data = ultimo ? ultimoSoData : false;
  await amb.gaveta.gravar('clientes', cliente);
  return cliente;
}

export function saldoDe(cliente) {
  const combinado = cliente.valor_combinado_centavos || 0;
  const pago = cliente.total_pago_centavos || 0;
  return {
    combinado_centavos: combinado,
    pago_centavos: pago,
    a_confirmar_centavos: cliente.a_confirmar_centavos || 0,
    em_aberto_centavos: Math.max(combinado - pago, 0),
    excedente_centavos: Math.max(pago - combinado, 0),
    quitado: combinado > 0 && pago >= combinado,
  };
}
