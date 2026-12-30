// PROCESSO C — CAIXA · ETAPA C2 — BALANÇO DO MÊS E PAINEL
// Entradas = lançamentos VERDES com data de pagamento no mês.
// Saídas   = despesas lançadas com data no mês.
// Balanço  = entradas - saídas.
// O que está AMARELO aparece separado ("a confirmar") e não entra na conta.
// Sem extrato bancário, o balanço mostra o que foi lançado e confirmado aqui.
//
// Erros desta etapa: C2-01 (mês inválido)

import { falha } from '../../erros.js';
import { somar } from '../../base/dinheiro.js';
import { mesValido, mesDe, dataLocalDe } from '../../base/datas.js';
import { listarClientes } from '../b-clientes/b1-ficha.js';

export async function balancoDoMes(amb, mes) {
  if (!mesValido(mes)) falha('C2-01', mes);
  const doMes = await amb.gaveta.listar('lancamentos', { mes });
  const verdes = doMes.filter((l) => l.estado === 'verde');
  const saidas = await amb.gaveta.listar('saidas', { mes });
  const entradas = somar(verdes, 'valor_centavos');
  const totalSaidas = somar(saidas, 'valor_centavos');

  const porCategoria = {};
  for (const s of saidas) porCategoria[s.categoria] = (porCategoria[s.categoria] || 0) + s.valor_centavos;

  return {
    mes,
    entradas_centavos: entradas,
    qtd_entradas: verdes.length,
    saidas_centavos: totalSaidas,
    qtd_saidas: saidas.length,
    balanco_centavos: entradas - totalSaidas,
    saidas_por_categoria: Object.entries(porCategoria).map(([categoria, centavos]) => ({ categoria, centavos })).sort((a, b) => b.centavos - a.centavos),
  };
}

// Tudo o que a tela inicial mostra, em um pedido só.
export async function painel(amb, mes) {
  const mesAtual = mes || mesDe(dataLocalDe(amb.agora()));
  const balanco = await balancoDoMes(amb, mesAtual);
  const amarelos = await amb.gaveta.listar('lancamentos', { estado: 'amarelo' }, { limite: 200 });
  const clientes = await listarClientes(amb);
  const nomes = Object.fromEntries(clientes.map((c) => [c.id, c.nome]));
  const devendo = clientes.filter((c) => c.saldo.em_aberto_centavos > 0);

  return {
    mes: mesAtual,
    balanco,
    a_confirmar: {
      qtd: amarelos.length,
      centavos: somar(amarelos, 'valor_centavos'),
      lancamentos: amarelos.map((l) => ({ ...l, cliente_nome: l.cliente_id ? nomes[l.cliente_id] || null : null })),
    },
    clientes: {
      total: clientes.length,
      devendo: devendo.length,
      em_aberto_centavos: devendo.reduce((n, c) => n + c.saldo.em_aberto_centavos, 0),
      em_alerta: clientes.filter((c) => c.alerta || (c.vencimento && c.vencimento.em_atraso)).slice(0, 12),
      mais_tempo_sem_pagar: devendo.slice(0, 8),
    },
  };
}
