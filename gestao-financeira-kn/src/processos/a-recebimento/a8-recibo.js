// PROCESSO A — RECEBIMENTO · ETAPA A8 — RECIBO
// Depois que o pagamento está CONFIRMADO (verde), a dona pode emitir o recibo para o cliente.
//
//   - O número é dado na primeira emissão e não muda mais: 0001/2026, 0002/2026... (recomeça a cada ano).
//   - Pedir o recibo de novo devolve o mesmo número (é a segunda via), nunca um número novo.
//   - Se o pagamento for reaberto (volta para amarelo), o recibo fica ANULADO (etapa A7).
//     Confirmando e emitindo de novo, o mesmo número volta a valer.
//   - Os dados de quem assina (nome, registro, CPF/CNPJ, cidade) e o texto padrão do
//     "referente a" vêm dos Ajustes (etapa D2), nunca do código.
//   - A situação do contrato (combinado, pago, em aberto) é fotografada na hora da emissão.
//
// Esta etapa devolve os DADOS do recibo e o texto pronto. O desenho (papel, imagem, PDF)
// é feito na tela: public/js/tela-recibo.js.
//
// Erros desta etapa: A8-01 (pagamento não confirmado), A8-02 (sem cliente)

import { falha } from '../../erros.js';
import { registrarHistorico } from '../../base/comum.js';
import { formatarReais } from '../../base/dinheiro.js';
import { porExtenso } from '../../base/extenso.js';
import { dataLocalDe, dataPorExtenso, dataBR } from '../../base/datas.js';
import { limpar, normalizarNome } from '../../base/texto.js';
import { obterLancamento } from './a6-hipotese.js';
import { saldoDe } from '../b-clientes/b2-saldo.js';
import { lerAjustes } from '../d-acesso/d2-ajustes.js';

// Como a forma de pagamento aparece: no quadro de dados do recibo (nome) e dentro da frase do texto (frase).
const FORMAS = {
  pix: { nome: 'Pix', frase: 'por Pix' },
  ted: { nome: 'TED', frase: 'por TED' },
  doc: { nome: 'DOC', frase: 'por DOC' },
  deposito: { nome: 'Depósito', frase: 'por depósito' },
  boleto: { nome: 'Boleto', frase: 'por boleto' },
  cartao: { nome: 'Cartão', frase: 'no cartão' },
  dinheiro: { nome: 'Dinheiro', frase: 'em dinheiro' },
  outro: { nome: 'Outra forma', frase: '' },
};

// Próximo número do ano. O contador fica na gaveta "ajustes", no registro "recibos".
async function proximoNumero(amb, agora) {
  const ano = dataLocalDe(agora).slice(0, 4);
  const contador = (await amb.gaveta.ler('ajustes', 'recibos')) || { id: 'recibos', criado_em: agora.toISOString(), por_ano: {} };
  const sequencia = (contador.por_ano[ano] || 0) + 1;
  contador.por_ano = { ...contador.por_ano, [ano]: sequencia };
  await amb.gaveta.gravar('ajustes', contador);
  return `${String(sequencia).padStart(4, '0')}/${ano}`;
}

function referentePadrao(l, cliente, ajustes) {
  const base = ajustes.recibo.referente_padrao;
  return base + (cliente.assunto ? ` (${cliente.assunto})` : '') + (l.observacao ? ` — ${l.observacao}` : '');
}

export function textoDoRecibo(r) {
  const linhas = [
    `RECIBO Nº ${r.numero}`,
    `Valor: ${r.valor_formatado}`,
    '',
    `${r.emitente.nome} declara ter recebido de ${r.cliente.nome}${r.cliente.documento ? ', CPF/CNPJ ' + r.cliente.documento : ''}, a importância de ${r.valor_formatado} (${r.valor_extenso}), referente a ${r.referente}.`,
    '',
    `Pagamento feito em ${r.data_pagamento}${r.hora_pagamento ? ' às ' + r.hora_pagamento : ''}${r.forma_na_frase ? ', ' + r.forma_na_frase : ''}${r.pago_por ? '. Quem pagou: ' + r.pago_por : ''}.`,
  ];
  if (r.id_transacao) linhas.push(`Código da transação: ${r.id_transacao}`);
  if (r.saldo) {
    linhas.push('', r.saldo.quitado
      ? `Contrato quitado: ${r.saldo.pago} de ${r.saldo.combinado}.`
      : `Situação do contrato: combinado ${r.saldo.combinado} · pago até aqui ${r.saldo.pago} · em aberto ${r.saldo.em_aberto}.`);
  }
  linhas.push('', r.local_e_data + '.', '', r.emitente.nome);
  const assinatura = [r.emitente.registro, r.emitente.documento].filter(Boolean).join(' · ');
  if (assinatura) linhas.push(assinatura);
  return linhas.join('\n');
}

function montarRecibo(l, cliente, ajustes) {
  const e = ajustes.recibo;
  const emitidoEm = dataLocalDe(l.recibo.emitido_em);
  const pagoPorOutro = l.pagador && l.pagador.nome && normalizarNome(l.pagador.nome) !== normalizarNome(cliente.nome) ? l.pagador.nome : null;
  const s = l.recibo.saldo;
  const r = {
    lancamento_id: l.id,
    numero: l.recibo.numero,
    emitido_em: l.recibo.emitido_em,
    emitido_por: l.recibo.emitido_por,
    valor_centavos: l.valor_centavos,
    valor_formatado: formatarReais(l.valor_centavos),
    valor_extenso: porExtenso(l.valor_centavos),
    cliente: { nome: cliente.nome, documento: cliente.documento || null },
    pago_por: pagoPorOutro,
    referente: l.recibo.referente || referentePadrao(l, cliente, ajustes),
    referente_editado: !!l.recibo.referente,
    data_pagamento: dataBR(l.data_local),
    hora_pagamento: l.hora_local ? l.hora_local.slice(0, 5) : null,
    forma: (FORMAS[l.tipo] || FORMAS.outro).nome,
    forma_na_frase: (FORMAS[l.tipo] || FORMAS.outro).frase,
    id_transacao: l.id_transacao || null,
    emitente: {
      nome: e.emitente_nome || ajustes.nome_escritorio,
      documento: e.emitente_documento || null,
      registro: e.emitente_registro || null,
      cidade: e.cidade || null,
    },
    local_e_data: (e.cidade ? e.cidade + ', ' : '') + dataPorExtenso(emitidoEm),
    saldo: e.mostrar_saldo && s && s.combinado_centavos > 0 ? {
      combinado: formatarReais(s.combinado_centavos),
      pago: formatarReais(s.pago_centavos),
      em_aberto: formatarReais(s.em_aberto_centavos),
      quitado: !!s.quitado,
    } : null,
  };
  r.texto = textoDoRecibo(r);
  return r;
}

// Emite o recibo (ou devolve a segunda via). "referente" troca o texto do "referente a" só neste recibo;
// texto vazio volta ao padrão dos Ajustes.
export async function emitirRecibo(amb, id, { referente } = {}) {
  const l = await obterLancamento(amb, id);
  if (l.estado !== 'verde') falha('A8-01', l.estado);
  const cliente = l.cliente_id ? await amb.gaveta.ler('clientes', l.cliente_id) : null;
  if (!cliente) falha('A8-02', l.cliente_id);

  const agora = amb.agora();
  const fotografia = () => { const s = saldoDe(cliente); return { combinado_centavos: s.combinado_centavos, pago_centavos: s.pago_centavos, em_aberto_centavos: s.em_aberto_centavos, quitado: s.quitado }; };
  let acao = null;
  if (!l.recibo) {
    l.recibo = { numero: await proximoNumero(amb, agora), emitido_em: agora.toISOString(), emitido_por: amb.quem, referente: null, anulado_em: null, saldo: fotografia() };
    acao = 'emitiu_recibo';
  } else if (l.recibo.anulado_em) {
    l.recibo = { ...l.recibo, emitido_em: agora.toISOString(), emitido_por: amb.quem, anulado_em: null, saldo: fotografia() };
    acao = 'emitiu_recibo';
  }
  if (referente !== undefined) {
    const novo = limpar(referente, 240);
    if (novo !== l.recibo.referente) { l.recibo.referente = novo; acao = acao || 'alterou_recibo'; }
  }
  if (acao) {
    await amb.gaveta.gravar('lancamentos', l);
    await registrarHistorico(amb, { acao, alvo_tipo: 'lancamento', alvo_id: l.id, detalhes: { numero: l.recibo.numero, valor_centavos: l.valor_centavos } });
  }
  return montarRecibo(l, cliente, await lerAjustes(amb));
}
