// PAINEL — ponto de partida: decide entre instalar, entrar ou mostrar as telas, e cuida da navegação.
import { api, quandoPerderSessao } from './api.js';
import { ctx } from './contexto.js';
import { el, limpar, icone, avisar, mostrarErro, campo, botao, juntar, remontarFolhas } from './ui.js';
import { telaPainel } from './tela-painel.js';
import { telaLancamentos } from './tela-lancamentos.js';
import { telaClientes } from './tela-clientes.js';
import { telaSaidas } from './tela-saidas.js';
import { telaAjustes, ajustesGravados } from './tela-ajustes.js';
import './tela-recibo.js';
import { registrarServico, blocoInstalar } from './instalar.js';

const TELAS = {
  painel: { rotulo: 'Painel', montar: telaPainel },
  lancamentos: { rotulo: 'Lançamentos', montar: telaLancamentos },
  clientes: { rotulo: 'Clientes', montar: telaClientes },
  saidas: { rotulo: 'Saídas', montar: telaSaidas },
  ajustes: { rotulo: 'Ajustes', montar: telaAjustes },
};

const raiz = document.getElementById('app');
let area = null;
let desenho = 0;
let telaMostrada = null; // para animar só quando troca de tela (e não a cada atualização de dados)

function telaAtual() {
  const nome = location.hash.replace('#', '');
  return TELAS[nome] ? nome : 'painel';
}

async function desenhar() {
  if (!area) return;
  const minha = ++desenho;
  const nome = telaAtual();
  document.querySelectorAll('[data-tela]').forEach((a) => a.classList.toggle('ativo', a.dataset.tela === nome));
  const nova = el('main', { class: 'tela', id: 'tela' });
  try {
    await ajustesGravados().catch(() => {}); // um ajuste recém-digitado é gravado antes de a tela ler os dados
    await TELAS[nome].montar(nova);
  } catch (e) {
    if (e.codigo === 'D1-07') return;
    juntar(nova, el('div', { class: 'aviso aviso-grave' }, icone('alerta'), el('span', { text: `${e.message}${e.codigo ? ' · código ' + e.codigo : ''}` })),
      botao('Tentar de novo', async () => desenhar(), ''));
  }
  if (minha !== desenho) return; // outra navegação começou depois desta
  const rolagem = window.scrollY;
  if (telaMostrada !== nome) nova.classList.add('chegando');
  telaMostrada = nome;
  area.replaceWith(nova);
  area = nova;
  window.scrollTo(0, rolagem);
}
// Depois de qualquer alteração: redesenha a tela de fundo E as janelas abertas (ficha do cliente, lançamento).
ctx.atualizar = async () => {
  await desenhar();
  await remontarFolhas();
};

function montarCasca() {
  const nav = (classe) => el('nav', { class: classe, 'aria-label': 'Telas' },
    Object.entries(TELAS).map(([nome, t]) => el('a', { href: '#' + nome, 'data-tela': nome }, icone(nome), el('span', { text: t.rotulo }))));
  area = el('main', { class: 'tela', id: 'tela' });
  juntar(limpar(raiz),
    el('header', { class: 'topo' },
      el('div', { class: 'marca-topo' }, el('span', { class: 'sigla', text: 'KN' }),
        el('div', {}, el('strong', { 'data-nome-escritorio': true, text: ctx.estado.nome_escritorio }), el('small', { text: 'Gestão financeira' }))),
      nav('nav-topo')),
    area,
    nav('nav-baixo'));
  desenhar();
}

function telaDeAcesso(titulo, explicacao, campos, rotuloBotao, enviar) {
  const form = el('form', { class: 'acesso' },
    el('div', { class: 'marca-topo' }, el('span', { class: 'sigla', text: 'KN' }), el('div', {}, el('strong', { text: 'Gestão Financeira KN' }))),
    el('h1', { text: titulo }), el('p', { class: 'explica', text: explicacao }), campos,
    el('button', { class: 'botao botao-primario botao-cheio', type: 'submit' }, rotuloBotao),
    blocoInstalar());
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const b = form.querySelector('button[type=submit]');
    b.disabled = true;
    try {
      await enviar();
      if (location.hash && location.hash !== '#painel') history.replaceState(null, '', location.pathname + location.search); // depois de entrar, começa pelo Painel
      await iniciar();
    } catch (e) { mostrarErro(e); } finally { b.disabled = false; }
  });
  area = null;
  juntar(limpar(raiz), form);
  const primeiro = form.querySelector('input');
  if (primeiro) primeiro.focus();
}

function telaInstalar() {
  const chave = el('input', { class: 'campo', type: 'password', autocomplete: 'off', required: true });
  const nome = el('input', { class: 'campo', type: 'text', maxlength: '60', autocomplete: 'name', required: true });
  const senha = el('input', { class: 'campo', type: 'password', autocomplete: 'new-password', minlength: '10', required: true });
  const repetir = el('input', { class: 'campo', type: 'password', autocomplete: 'new-password', minlength: '10', required: true });
  telaDeAcesso('Primeiro acesso', 'Crie a senha da ferramenta. Isso é feito uma única vez.',
    [campo('Chave de instalação', chave, 'Foi definida por quem publicou a ferramenta.'), campo('Seu nome', nome, 'Aparece no histórico de cada confirmação.'),
      campo('Crie uma senha (10 caracteres ou mais)', senha), campo('Repita a senha', repetir)],
    'Criar senha e entrar', async () => {
      if (senha.value !== repetir.value) throw new Error('As duas senhas não são iguais.');
      await api('POST', '/api/instalar', { chave: chave.value, nome: nome.value, senha: senha.value });
    });
}

function telaEntrar() {
  const senha = el('input', { class: 'campo', type: 'password', autocomplete: 'current-password', required: true });
  telaDeAcesso('Entrar', 'Digite a sua senha para abrir o financeiro.', [campo('Senha', senha)], 'Entrar',
    async () => { await api('POST', '/api/entrar', { senha: senha.value }); });
}

let servicoLigado = false;
async function iniciar() {
  if (!servicoLigado) { servicoLigado = true; registrarServico(); }
  try {
    ctx.estado = await api('GET', '/api/estado');
  } catch (e) {
    juntar(limpar(raiz), el('div', { class: 'acesso' }, el('h1', { text: 'Não foi possível abrir' }),
      el('p', { text: `${e.message}${e.codigo ? ' · código ' + e.codigo : ''}` }), botao('Tentar de novo', async () => iniciar(), 'botao-primario')));
    return;
  }
  document.title = ctx.estado.nome_escritorio + ' — Gestão financeira';
  if (!ctx.estado.instalado) return telaInstalar();
  if (!ctx.estado.logado) return telaEntrar();
  montarCasca();
}

quandoPerderSessao(() => { if (area) { avisar('Sua sessão terminou. Entre de novo.', 'info'); telaEntrar(); } });
window.addEventListener('hashchange', () => { if (area) { window.scrollTo(0, 0); desenhar(); } });
// ao voltar para a aba, busca o que chegou enquanto ela estava fechada (sem atrapalhar uma janela aberta)
document.addEventListener('visibilitychange', () => { if (!document.hidden && area && !document.querySelector('dialog[open]')) desenhar(); });

export { iniciar };
if (!window.GFKN_ESPERAR) iniciar();
