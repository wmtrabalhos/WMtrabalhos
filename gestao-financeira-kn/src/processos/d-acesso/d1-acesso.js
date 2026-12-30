// PROCESSO D — ACESSO · ETAPA D1 — SENHA, SESSÃO E BLOQUEIO DE APARELHOS
// Primeira versão: uma única pessoa usa a ferramenta (a dona do escritório).
//   - Instalação: cria a senha. Exige a CHAVE_INSTALACAO, definida na hospedagem,
//     para que ninguém mais consiga criar a senha de uma ferramenta recém-publicada.
//   - Entrar: senha -> sessão guardada num cookie que o navegador não deixa o JavaScript ler.
//   - Cinco senhas erradas seguidas travam a entrada por 15 minutos.
//   - Aparelho perdido: entrar por outro aparelho e usar "Bloquear os outros aparelhos".
// A senha nunca é guardada: guarda-se só o resultado de uma conta sem volta (PBKDF2).
//
// Erros desta etapa: D1-01 a D1-09
//
// QUANDO ENTRAREM MAIS PESSOAS: o histórico já grava "quem"; falta criar a lista de usuários aqui.

import { Falha, falha } from '../../erros.js';
import { hex, iguaisSeguro, registrarHistorico } from '../../base/comum.js';
import { limpar } from '../../base/texto.js';

const COOKIE = 'gfkn_sessao';
const VALIDADE_DIAS = 30;
const ITERACOES = 100000;
const MAX_FALHAS = 5;
const TRAVA_MINUTOS = 15;

async function derivar(senha, salHex, iteracoes) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const sal = new Uint8Array(salHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, chave, 256);
  return hex(bits);
}

function sortear(nBytes) {
  const b = new Uint8Array(nBytes);
  crypto.getRandomValues(b);
  return hex(b);
}

async function idDaSessao(token) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}

function lerCookie(req) {
  const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=([a-f0-9]{64})').exec(req.headers.get('Cookie') || '');
  return m ? m[1] : null;
}

function cookieDe(token, req, apagar) {
  const seguro = new URL(req.url).protocol === 'https:' ? ' Secure;' : '';
  const idade = apagar ? 0 : VALIDADE_DIAS * 24 * 3600;
  return `${COOKIE}=${apagar ? '' : token}; Path=/; HttpOnly;${seguro} SameSite=Strict; Max-Age=${idade}`;
}

async function lerAcesso(amb) {
  return amb.gaveta.ler('ajustes', 'acesso');
}

async function novaSessao(amb, req) {
  const token = sortear(32);
  const agora = amb.agora();
  await amb.gaveta.gravar('sessoes', {
    id: await idDaSessao(token),
    criado_em: agora.toISOString(),
    expira_em: new Date(agora.getTime() + VALIDADE_DIAS * 24 * 3600 * 1000).toISOString(),
    aparelho: limpar(req.headers.get('User-Agent'), 160),
  });
  return token;
}

export async function estado(amb, req) {
  if (amb.acesso_externo) return { instalado: true, logado: true, nome: amb.acesso_externo.nome, sem_senha: true };
  const acesso = await lerAcesso(amb);
  if (!acesso) return { instalado: false, logado: false };
  const usuario = await autenticar(amb, req).catch(() => null);
  return { instalado: true, logado: !!usuario, nome: usuario ? usuario.nome : null };
}

export async function instalar(amb, req, { chave, nome, senha } = {}) {
  const esperada = amb.config && amb.config.CHAVE_INSTALACAO;
  if (!esperada) falha('D1-01');
  if (await lerAcesso(amb)) falha('D1-04');
  if (!chave || !iguaisSeguro(chave, esperada)) falha('D1-02');
  if (!senha || String(senha).length < 10) falha('D1-03');
  const sal = sortear(16);
  const agora = amb.agora().toISOString();
  await amb.gaveta.gravar('ajustes', {
    id: 'acesso', criado_em: agora, nome: limpar(nome, 60) || 'Dona do escritório',
    sal, iteracoes: ITERACOES, hash: await derivar(String(senha), sal, ITERACOES), falhas: 0, travado_ate: null,
  });
  amb.quem = limpar(nome, 60) || 'Dona do escritório';
  await registrarHistorico(amb, { acao: 'instalou', alvo_tipo: 'acesso', alvo_id: 'acesso', detalhes: null });
  const token = await novaSessao(amb, req);
  return { cookie: cookieDe(token, req) };
}

export async function entrar(amb, req, { senha } = {}) {
  const acesso = await lerAcesso(amb);
  if (!acesso) falha('D1-09');
  const agora = amb.agora();
  if (acesso.travado_ate && acesso.travado_ate > agora.toISOString()) falha('D1-06');
  const certo = senha && iguaisSeguro(await derivar(String(senha), acesso.sal, acesso.iteracoes), acesso.hash);
  if (!certo) {
    acesso.falhas = (acesso.falhas || 0) + 1;
    if (acesso.falhas >= MAX_FALHAS) {
      acesso.travado_ate = new Date(agora.getTime() + TRAVA_MINUTOS * 60000).toISOString();
      acesso.falhas = 0;
    }
    await amb.gaveta.gravar('ajustes', acesso);
    falha('D1-05');
  }
  if (acesso.falhas || acesso.travado_ate) {
    acesso.falhas = 0; acesso.travado_ate = null;
    await amb.gaveta.gravar('ajustes', acesso);
  }
  const token = await novaSessao(amb, req);
  return { cookie: cookieDe(token, req), nome: acesso.nome };
}

// Confere a sessão do pedido. Devolve { nome, sessao_id } ou lança D1-07.
export async function autenticar(amb, req) {
  if (amb.acesso_externo) return { nome: amb.acesso_externo.nome, sessao_id: null };
  const token = lerCookie(req);
  if (!token) falha('D1-07');
  const id = await idDaSessao(token);
  const sessao = await amb.gaveta.ler('sessoes', id);
  if (!sessao) falha('D1-07');
  if (sessao.expira_em < amb.agora().toISOString()) {
    await amb.gaveta.apagar('sessoes', id);
    falha('D1-07', 'vencida');
  }
  const acesso = await lerAcesso(amb);
  return { nome: acesso ? acesso.nome : 'Dona do escritório', sessao_id: id };
}

// Toda alteração precisa do cabeçalho X-GFKN, que só o próprio painel envia (proteção contra sites de terceiros).
export function conferirOrigem(amb, req) {
  if (amb.acesso_externo) return;
  if (req.method !== 'GET' && req.headers.get('X-GFKN') !== '1') throw new Falha('D1-08');
}

export async function sair(amb, req, usuario) {
  if (usuario && usuario.sessao_id) await amb.gaveta.apagar('sessoes', usuario.sessao_id);
  return { cookie: cookieDe('', req, true) };
}

export async function listarAparelhos(amb, usuario) {
  const sessoes = await amb.gaveta.listar('sessoes');
  return sessoes.map((s) => ({ criado_em: s.criado_em, aparelho: s.aparelho, este: s.id === (usuario && usuario.sessao_id) }));
}

// Encerra todas as sessões, menos a de quem pediu.
export async function bloquearOutrosAparelhos(amb, usuario) {
  const sessoes = await amb.gaveta.listar('sessoes');
  let n = 0;
  for (const s of sessoes) {
    if (s.id === (usuario && usuario.sessao_id)) continue;
    await amb.gaveta.apagar('sessoes', s.id);
    n++;
  }
  await registrarHistorico(amb, { acao: 'bloqueou_aparelhos', alvo_tipo: 'acesso', alvo_id: 'acesso', detalhes: { encerradas: n } });
  return { encerradas: n };
}

export async function trocarSenha(amb, usuario, { senha_atual, senha_nova } = {}) {
  const acesso = await lerAcesso(amb);
  if (!acesso) falha('D1-09');
  if (!senha_atual || !iguaisSeguro(await derivar(String(senha_atual), acesso.sal, acesso.iteracoes), acesso.hash)) falha('D1-05');
  if (!senha_nova || String(senha_nova).length < 10) falha('D1-03');
  acesso.sal = sortear(16);
  acesso.iteracoes = ITERACOES;
  acesso.hash = await derivar(String(senha_nova), acesso.sal, ITERACOES);
  await amb.gaveta.gravar('ajustes', acesso);
  await registrarHistorico(amb, { acao: 'trocou_senha', alvo_tipo: 'acesso', alvo_id: 'acesso', detalhes: null });
  return bloquearOutrosAparelhos(amb, usuario);
}
