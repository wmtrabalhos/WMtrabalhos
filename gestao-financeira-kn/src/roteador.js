// BASE — ROTEADOR
// Recebe cada pedido do painel (ou da Meta) e entrega à etapa certa.
// A tabela ROTAS é o índice da ferramenta: cada linha diz qual endereço chama qual etapa.
// Todo erro sai no mesmo formato:  { erro: { codigo, etapa, mensagem } }
//
// Erros desta peça: Z0-01 (erro não previsto), Z0-02 (pedido incompleto), Z0-03 (endereço inexistente)

import { Falha, falha, registrarOcorrencia, ETAPAS } from './erros.js';
import { mesDe, dataLocalDe } from './base/datas.js';
import * as acesso from './processos/d-acesso/d1-acesso.js';
import { lerAjustes, gravarAjustes } from './processos/d-acesso/d2-ajustes.js';
import { entradaPorArquivo, entradaManual } from './processos/a-recebimento/a1-entrada-painel.js';
import { responderVerificacao, receberAviso, reprocessarEntrada } from './processos/a-recebimento/a1-entrada-whatsapp.js';
import { lerArquivo } from './processos/a-recebimento/a2-arquivo.js';
import { obterLancamento, listarLancamentos } from './processos/a-recebimento/a6-hipotese.js';
import { confirmar, negar, reabrir, corrigir } from './processos/a-recebimento/a7-decisao.js';
import { relerComprovante } from './processos/a-recebimento/fluxo.js';
import { emitirRecibo } from './processos/a-recebimento/a8-recibo.js';
import { criarCliente, atualizarCliente, listarClientes, fichaCompleta } from './processos/b-clientes/b1-ficha.js';
import { criarSaida, alterarSaida, apagarSaida, listarSaidas, CATEGORIAS } from './processos/c-caixa/c1-saidas.js';
import { painel, balancoDoMes } from './processos/c-caixa/c2-balanco.js';

const CABECALHOS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

function json(dados, status = 200, extras = {}) {
  return new Response(JSON.stringify(dados), { status, headers: { ...CABECALHOS, ...extras } });
}

async function corpo(req) {
  try { return await req.json(); } catch (_) { falha('Z0-02'); }
}

async function nomesDosClientes(amb) {
  const todos = await amb.gaveta.listar('clientes');
  return Object.fromEntries(todos.map((c) => [c.id, c.nome]));
}

async function comNomes(amb, lancamentos) {
  const nomes = await nomesDosClientes(amb);
  return lancamentos.map((l) => ({ ...l, cliente_nome: l.cliente_id ? nomes[l.cliente_id] || null : null }));
}

// [método, endereço, função, aberta?]  — "aberta" = não exige estar logado
const ROTAS = [
  // ----- D1 Acesso
  ['GET', '/api/estado', async (amb, req) => ({ ...(await acesso.estado(amb, req)), nome_escritorio: (await lerAjustes(amb)).nome_escritorio, leitor: amb.leitor ? amb.leitor.nome : null }), true],
  ['POST', '/api/instalar', async (amb, req) => { const r = await acesso.instalar(amb, req, await corpo(req)); return { _cookie: r.cookie, ok: true }; }, true],
  ['POST', '/api/entrar', async (amb, req) => { const r = await acesso.entrar(amb, req, await corpo(req)); return { _cookie: r.cookie, ok: true, nome: r.nome }; }, true],
  ['POST', '/api/sair', async (amb, req, p, u) => { const r = await acesso.sair(amb, req, u); return { _cookie: r.cookie, ok: true }; }],
  ['GET', '/api/aparelhos', (amb, req, p, u) => acesso.listarAparelhos(amb, u)],
  ['POST', '/api/aparelhos/bloquear-outros', (amb, req, p, u) => acesso.bloquearOutrosAparelhos(amb, u)],
  ['POST', '/api/senha', async (amb, req, p, u) => acesso.trocarSenha(amb, u, await corpo(req))],
  // ----- D2 Ajustes
  ['GET', '/api/ajustes', (amb) => lerAjustes(amb)],
  ['PUT', '/api/ajustes', async (amb, req) => gravarAjustes(amb, await corpo(req))],
  ['GET', '/api/ocorrencias', (amb) => amb.gaveta.listar('ocorrencias', {}, { limite: 50 })],
  ['GET', '/api/etapas', () => ETAPAS],
  // ----- C2 Painel e balanço
  ['GET', '/api/painel', (amb, req, p, u, url) => painel(amb, url.searchParams.get('mes') || undefined)],
  ['GET', '/api/balanco', (amb, req, p, u, url) => balancoDoMes(amb, url.searchParams.get('mes') || mesDe(dataLocalDe(amb.agora())))],
  // ----- A Recebimento
  ['GET', '/api/lancamentos', async (amb, req, p, u, url) => comNomes(amb, await listarLancamentos(amb, {
    estado: url.searchParams.get('estado') || undefined, mes: url.searchParams.get('mes') || undefined, cliente_id: url.searchParams.get('cliente_id') || undefined }))],
  ['POST', '/api/lancamentos/arquivo', async (amb, req) => { const r = await entradaPorArquivo(amb, req); return { ...r, lancamento: (await comNomes(amb, [r.lancamento]))[0] }; }],
  ['POST', '/api/lancamentos/manual', async (amb, req) => entradaManual(amb, await corpo(req))],
  ['GET', '/api/lancamentos/:id', async (amb, req, p) => {
    const l = (await comNomes(amb, [await obterLancamento(amb, p.id)]))[0];
    const arquivos = [];
    for (const id of l.arquivo_ids) {
      const ficha = await amb.gaveta.ler('arquivos', id);
      if (ficha) arquivos.push({ id: ficha.id, tipo: ficha.tipo, nome: ficha.nome });
    }
    return { lancamento: l, arquivos, historico: await amb.gaveta.listar('historico', { alvo_id: p.id }, { limite: 30 }) };
  }],
  ['POST', '/api/lancamentos/:id/confirmar', async (amb, req, p) => confirmar(amb, p.id, await corpo(req))],
  ['POST', '/api/lancamentos/:id/negar', async (amb, req, p) => negar(amb, p.id, await corpo(req))],
  ['POST', '/api/lancamentos/:id/reabrir', (amb, req, p) => reabrir(amb, p.id)],
  ['POST', '/api/lancamentos/:id/reler', (amb, req, p) => relerComprovante(amb, p.id)],
  ['PATCH', '/api/lancamentos/:id', async (amb, req, p) => corrigir(amb, p.id, await corpo(req))],
  ['POST', '/api/lancamentos/:id/recibo', async (amb, req, p) => emitirRecibo(amb, p.id, await corpo(req))],
  ['GET', '/api/arquivos/:id', async (amb, req, p) => {
    const { ficha, bytes } = await lerArquivo(amb, p.id);
    return new Response(bytes, { headers: { 'Content-Type': ficha.tipo, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' } });
  }],
  ['GET', '/api/entradas', async (amb) => (await amb.gaveta.listar('entradas', {}, { limite: 50 })).map((e) => ({ id: e.id, criado_em: e.criado_em, estado: e.estado, codigo: e.codigo, lancamento_id: e.lancamento_id, tipo: e.mensagem && e.mensagem.tipo, remetente: e.mensagem && e.mensagem.remetente }))],
  ['POST', '/api/entradas/:id/reprocessar', async (amb, req, p) => { const e = await reprocessarEntrada(amb, p.id); return { estado: e ? e.estado : null, codigo: e ? e.codigo : null }; }],
  // ----- B Clientes
  ['GET', '/api/clientes', (amb, req, p, u, url) => listarClientes(amb, { arquivados: url.searchParams.get('arquivados') === '1' })],
  ['POST', '/api/clientes', async (amb, req) => criarCliente(amb, await corpo(req))],
  ['GET', '/api/clientes/:id', (amb, req, p) => fichaCompleta(amb, p.id)],
  ['PATCH', '/api/clientes/:id', async (amb, req, p) => atualizarCliente(amb, p.id, await corpo(req))],
  // ----- C1 Saídas
  ['GET', '/api/saidas', async (amb, req, p, u, url) => ({ saidas: await listarSaidas(amb, url.searchParams.get('mes') || undefined), categorias: CATEGORIAS })],
  ['POST', '/api/saidas', async (amb, req) => criarSaida(amb, await corpo(req))],
  ['PATCH', '/api/saidas/:id', async (amb, req, p) => alterarSaida(amb, p.id, await corpo(req))],
  ['DELETE', '/api/saidas/:id', async (amb, req, p) => { await apagarSaida(amb, p.id); return { ok: true }; }],
].map(([metodo, caminho, funcao, aberta]) => ({
  metodo, funcao, aberta: !!aberta,
  padrao: new RegExp('^' + caminho.replace(/:([a-z_]+)/g, '(?<$1>[^/]+)') + '$'),
}));

export async function rotear(req, amb) {
  const url = new URL(req.url);
  try {
    // ----- A1 WhatsApp (a Meta não usa senha: confere-se o token e a assinatura)
    if (url.pathname === '/webhook/whatsapp') {
      if (req.method === 'GET') return new Response(responderVerificacao(amb, url), { status: 200, headers: { 'Content-Type': 'text/plain' } });
      if (req.method === 'POST') return json(await receberAviso(amb, req));
      falha('Z0-03');
    }
    for (const rota of ROTAS) {
      if (rota.metodo !== req.method) continue;
      const m = rota.padrao.exec(url.pathname);
      if (!m) continue;
      acesso.conferirOrigem(amb, req);
      let usuario = null;
      if (!rota.aberta) {
        usuario = await acesso.autenticar(amb, req);
        amb.quem = usuario.nome;
      }
      const parametros = Object.fromEntries(Object.entries(m.groups || {}).map(([k, v]) => [k, decodeURIComponent(v)]));
      const resultado = await rota.funcao(amb, req, parametros, usuario, url);
      if (resultado instanceof Response) return resultado;
      if (resultado && resultado._cookie) {
        const { _cookie, ...resto } = resultado;
        return json(resto, 200, { 'Set-Cookie': _cookie });
      }
      return json(resultado === undefined ? { ok: true } : resultado);
    }
    falha('Z0-03', `${req.method} ${url.pathname}`);
  } catch (e) {
    const f = e instanceof Falha ? e : new Falha('Z0-01', e && e.message);
    // Erros esperados de uso (4xx) não poluem as Ocorrências; os demais ficam registrados.
    if (!(e instanceof Falha) || f.http >= 500) await registrarOcorrencia(amb, e, `${req.method} ${url.pathname}`);
    return json({ erro: { codigo: f.codigo, etapa: f.etapa, mensagem: f.message } }, f.http);
  }
}
