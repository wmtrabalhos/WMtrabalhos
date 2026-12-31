// PROCESSO B — CLIENTES · ETAPA B1 — FICHA
// Cadastro do cliente: nome, valor combinado, parcela e vencimento (opcionais),
// limite de alerta próprio (opcional) e os pagadores conhecidos.
//
// Erros desta etapa: B1-01 (sem nome), B1-02 (não encontrado), B1-03 (nome repetido), B1-04 (campo inválido)

import { falha } from '../../erros.js';
import { novoId, registrarHistorico } from '../../base/comum.js';
import { lerValor } from '../../base/dinheiro.js';
import { limpar, normalizarNome, mascararDocumento, soDigitos } from '../../base/texto.js';
import { situacaoDoCliente } from './b3-contador.js';
import { fichaEmDia } from './b2-saldo.js';
import { lerAjustes } from '../d-acesso/d2-ajustes.js';

function inteiroOuNada(v, min, max) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) falha('B1-04', String(v));
  return n;
}

function valorOuZero(v, obrigatorio) {
  if (v === null || v === undefined || v === '') return obrigatorio ? 0 : null;
  const c = lerValor(v);
  if (c === null) falha('B1-04', String(v));
  return c;
}

async function conferirNome(amb, nome, ignorarId) {
  if (!nome) falha('B1-01');
  const n = normalizarNome(nome);
  const todos = await amb.gaveta.listar('clientes');
  if (todos.some((c) => !c.arquivado && c.id !== ignorarId && normalizarNome(c.nome) === n)) falha('B1-03', nome);
}

function aplicarCampos(cliente, campos) {
  if ('nome' in campos) cliente.nome = limpar(campos.nome, 120);
  if ('documento' in campos) {
    cliente.documento = campos.documento ? mascararDocumento(campos.documento) : null;
    if (campos.documento && !cliente.documento) falha('B1-04', 'documento');
  }
  if ('telefone' in campos) cliente.telefone = soDigitos(campos.telefone).slice(0, 15) || null;
  if ('assunto' in campos) cliente.assunto = limpar(campos.assunto, 120);
  if ('valor_combinado' in campos) cliente.valor_combinado_centavos = valorOuZero(campos.valor_combinado, true);
  if ('parcela' in campos) cliente.parcela_centavos = valorOuZero(campos.parcela, false);
  if ('dia_vencimento' in campos) cliente.dia_vencimento = inteiroOuNada(campos.dia_vencimento, 1, 31);
  if ('alerta_dias' in campos) cliente.alerta_dias = inteiroOuNada(campos.alerta_dias, 1, 3650);
  if ('observacao' in campos) cliente.observacao = limpar(campos.observacao, 500);
  if (Array.isArray(campos.pagadores)) {
    cliente.pagadores = campos.pagadores.slice(0, 30)
      .map((p) => ({ nome: limpar(p && p.nome, 120), documento: p && p.documento ? mascararDocumento(p.documento) : null }))
      .filter((p) => p.nome || p.documento);
  }
}

export async function criarCliente(amb, campos = {}) {
  const nome = limpar(campos.nome, 120);
  await conferirNome(amb, nome);
  const agora = amb.agora();
  const cliente = {
    id: novoId('cli', agora), criado_em: agora.toISOString(), atualizado_em: agora.toISOString(),
    nome, documento: null, telefone: null, assunto: null,
    valor_combinado_centavos: 0, parcela_centavos: null, dia_vencimento: null, alerta_dias: null,
    observacao: null, pagadores: [], arquivado: false,
    total_pago_centavos: 0, a_confirmar_centavos: 0, qtd_pagamentos: 0, ultimo_pagamento_em: null, ultima_confirmacao_em: null,
  };
  aplicarCampos(cliente, campos);
  await amb.gaveta.gravar('clientes', cliente);
  await registrarHistorico(amb, { acao: 'criou_cliente', alvo_tipo: 'cliente', alvo_id: cliente.id, detalhes: { nome: cliente.nome, valor_combinado_centavos: cliente.valor_combinado_centavos } });
  return cliente;
}

export async function obterCliente(amb, id) {
  const c = await amb.gaveta.ler('clientes', id);
  if (!c) falha('B1-02', id);
  return c;
}

export async function atualizarCliente(amb, id, campos = {}) {
  const cliente = await obterCliente(amb, id);
  const antes = { nome: cliente.nome, valor_combinado_centavos: cliente.valor_combinado_centavos, parcela_centavos: cliente.parcela_centavos, dia_vencimento: cliente.dia_vencimento, alerta_dias: cliente.alerta_dias };
  if ('nome' in campos) await conferirNome(amb, limpar(campos.nome, 120), id);
  aplicarCampos(cliente, campos);
  if ('arquivado' in campos) {
    if (!campos.arquivado && cliente.arquivado) await conferirNome(amb, cliente.nome, id);
    cliente.arquivado = !!campos.arquivado;
  }
  cliente.atualizado_em = amb.agora().toISOString();
  await amb.gaveta.gravar('clientes', cliente);
  const depois = { nome: cliente.nome, valor_combinado_centavos: cliente.valor_combinado_centavos, parcela_centavos: cliente.parcela_centavos, dia_vencimento: cliente.dia_vencimento, alerta_dias: cliente.alerta_dias, arquivado: cliente.arquivado };
  await registrarHistorico(amb, { acao: 'alterou_cliente', alvo_tipo: 'cliente', alvo_id: id, detalhes: { antes, depois } });
  return cliente;
}

// Junta a ficha com saldo, contador e alerta, do jeito que as telas mostram.
export function comSituacao(cliente, ajustes, agora) {
  return { ...cliente, ...situacaoDoCliente(cliente, ajustes, agora) };
}

// Lista de clientes: quem está há mais tempo sem pagar (e ainda deve) vem primeiro.
export async function listarClientes(amb, { arquivados } = {}) {
  const ajustes = await lerAjustes(amb);
  const agora = amb.agora();
  const todos = await Promise.all((await amb.gaveta.listar('clientes')).map((c) => fichaEmDia(amb, c)));
  return todos
    .filter((c) => !!c.arquivado === !!arquivados)
    .map((c) => comSituacao(c, ajustes, agora))
    .sort((a, b) => {
      const da = a.saldo.em_aberto_centavos > 0 ? 1 : 0;
      const db = b.saldo.em_aberto_centavos > 0 ? 1 : 0;
      if (da !== db) return db - da;
      if (a.contador.total_minutos !== b.contador.total_minutos) return b.contador.total_minutos - a.contador.total_minutos;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
}

export async function fichaCompleta(amb, id) {
  const cliente = await fichaEmDia(amb, await obterCliente(amb, id));
  const ajustes = await lerAjustes(amb);
  const lancamentos = await amb.gaveta.listar('lancamentos', { cliente_id: id });
  const historico = await amb.gaveta.listar('historico', { alvo_id: id }, { limite: 30 });
  return { cliente: comSituacao(cliente, ajustes, amb.agora()), lancamentos, historico };
}
