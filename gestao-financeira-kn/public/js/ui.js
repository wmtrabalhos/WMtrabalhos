// PAINEL — peças de tela usadas por todas as telas: criar elementos, formatar, folhas (janelas), avisos.

// Cria um elemento. Texto sempre entra como texto (nunca como HTML), então nada vindo
// de um comprovante consegue "injetar" código na tela.
export function el(tag, attrs, ...filhos) {
  const no = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') no.className = v;
    else if (k === 'text') no.textContent = v;
    else if (k.startsWith('on')) no.addEventListener(k.slice(2), v);
    else if (k === 'value') no.value = v;
    else if (k === 'style') no.style.cssText = v; // pelo CSSOM, para funcionar com a política de segurança da página
    else if (v === true) no.setAttribute(k, '');
    else no.setAttribute(k, v);
  }
  for (const f of filhos.flat(Infinity)) {
    if (f === null || f === undefined || f === false) continue;
    no.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return no;
}

export function limpar(no) { while (no.firstChild) no.removeChild(no.firstChild); return no; }

// Acrescenta filhos a um nó já existente, pulando o que for vazio (o "append" do navegador escreveria "null" na tela).
export function juntar(no, ...filhos) {
  for (const f of filhos.flat(Infinity)) {
    if (f === null || f === undefined || f === false) continue;
    no.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return no;
}

// ---------- Ícones (desenhos fixos, não vêm de fora)
const DESENHOS = {
  painel: '<rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/>',
  lancamentos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.900 6.500 5.500"/><circle cx="17.500" cy="9" r="2.500"/><path d="M17 14.600c2.400.2 4 1.700 4.500 4.400"/>',
  saidas: '<path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900l2.100 2.100M17 17l2.100 2.100M19.100 4.900L17 7M7 17l-2.100 2.100"/>',
  amarelo: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  verde: '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5-6"/>',
  vermelho: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  enviar: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.500"/>',
  esquerda: '<path d="M15 5l-7 7 7 7"/>',
  direita: '<path d="M9 5l7 7-7 7"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lapis: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
};
export function icone(nome, classe) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icone' + (classe ? ' ' + classe : ''));
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = DESENHOS[nome] || '';
  return svg;
}

// ---------- Formatos
export function reais(centavos) {
  if (centavos === null || centavos === undefined) return '—';
  const n = Math.round(Number(centavos) || 0);
  const abs = Math.abs(n);
  const inteiro = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '−' : ''}R$ ${inteiro},${String(abs % 100).padStart(2, '0')}`;
}
export function valorParaCampo(centavos) {
  if (!centavos && centavos !== 0) return '';
  return `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, '0')}`;
}
export function dataBR(dataLocal) {
  if (!dataLocal) return 'sem data';
  const [a, m, d] = dataLocal.split('-');
  return `${d}/${m}/${a}`;
}
const FUSO_MS = -3 * 3600 * 1000; // Brasília
export function hojeLocal() { return new Date(Date.now() + FUSO_MS).toISOString().slice(0, 10); }
export function mesAtual() { return hojeLocal().slice(0, 7); }
export function instanteBR(iso) {
  if (!iso) return '';
  const t = new Date(new Date(iso).getTime() + FUSO_MS).toISOString();
  return `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)} às ${t.slice(11, 16)}`;
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function nomeDoMes(mes) { const [a, m] = mes.split('-'); return `${MESES[Number(m) - 1]} de ${a}`; }
export function mesVizinho(mes, passo) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 + passo, 1));
  return d.toISOString().slice(0, 7);
}
// Contador: "12 d 4 h 10 min" a partir de um instante, pelo relógio do aparelho.
export function contadorDesde(iso) {
  const total = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  const d = Math.floor(total / 1440), h = Math.floor((total % 1440) / 60), m = total % 60;
  return `${d} d ${h} h ${m} min`;
}

export const ESTADOS = {
  amarelo: { rotulo: 'A confirmar', icone: 'amarelo' },
  verde: { rotulo: 'Confirmado', icone: 'verde' },
  vermelho: { rotulo: 'Negado', icone: 'vermelho' },
};
export const TIPOS = { pix: 'Pix', ted: 'TED', doc: 'DOC', deposito: 'Depósito', boleto: 'Boleto', cartao: 'Cartão', dinheiro: 'Dinheiro', outro: 'Outro' };
export const ORIGENS = { painel: 'Enviado pelo painel', whatsapp: 'Recebido pelo WhatsApp', manual: 'Lançado à mão', conversa: 'Recebido pelo WhatsApp' };
// 'conversa' é a entrada de teste que faz o papel do WhatsApp; na tela aparece como o WhatsApp, a pedido do contratante.

export function selo(estado) {
  const e = ESTADOS[estado] || ESTADOS.amarelo;
  return el('span', { class: 'selo selo-' + estado }, icone(e.icone), e.rotulo);
}

// ---------- Avisos rápidos no rodapé
// A área de avisos mora dentro da janela aberta mais recente (ou da página, se não houver janela):
// assim o aviso nunca fica escondido atrás de uma janela.
function areaDeAvisos() {
  let area = document.getElementById('avisos');
  if (!area) area = el('div', { id: 'avisos', role: 'status', 'aria-live': 'polite' });
  const abertas = document.querySelectorAll('dialog[open]');
  const destino = abertas.length ? abertas[abertas.length - 1] : document.body;
  if (area.parentNode !== destino) destino.append(area);
  return area;
}
export function avisar(texto, tipo = 'info', ms) {
  const area = areaDeAvisos();
  while (area.children.length >= 2) area.firstChild.remove();
  const no = el('div', { class: 'aviso-rapido aviso-' + tipo }, texto);
  area.append(no);
  setTimeout(() => no.remove(), ms || (tipo === 'erro' ? 7000 : 3500));
  return no;
}
// Todo erro aparece com o código da etapa: é ele que diz onde mexer (docs/CODIGOS-DE-ERRO.md).
export function mostrarErro(e) {
  const codigo = e && e.codigo ? ` · código ${e.codigo}` : '';
  avisar(((e && e.message) || 'Algo deu errado.') + codigo, 'erro');
}

// ---------- Folha: janela que sobe por cima da tela. Fechar não altera nada.
export function abrirFolha(titulo, montar, { larga } = {}) {
  const corpo = el('div', { class: 'folha-corpo' });
  const rodape = el('footer', { class: 'folha-rodape' });
  const dlg = el('dialog', { class: 'folha' + (larga ? ' folha-larga' : '') },
    el('header', { class: 'folha-topo' },
      el('h2', { text: titulo }),
      el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Fechar', onclick: () => dlg.close() }, icone('fechar'))),
    corpo, rodape);
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { areaDeAvisos(); dlg.remove(); if (controle.aoFechar) controle.aoFechar(); });
  const controle = {
    corpo, rodape, fechar: () => dlg.close(), aoFechar: null,
    titulo(t) { dlg.querySelector('h2').textContent = t; },
    async remontar() {
      const novo = el('div', { class: 'folha-corpo' });
      const novoRodape = el('footer', { class: 'folha-rodape' });
      controle.corpo = novo; controle.rodape = novoRodape;
      await montar(novo, controle);
      const rolagem = dlg.querySelector('.folha-corpo').scrollTop;
      dlg.querySelector('.folha-corpo').replaceWith(novo);
      dlg.querySelector('.folha-rodape').replaceWith(novoRodape);
      novo.scrollTop = rolagem;
    },
  };
  document.body.append(dlg);
  dlg.showModal();
  controle.remontar().catch((e) => { mostrarErro(e); dlg.close(); });
  return controle;
}

// Pergunta de sim ou não, dentro da página. Devolve true/false; com "campo", devolve o texto digitado (ou null).
export function perguntar({ titulo, texto, sim = 'Confirmar', nao = 'Voltar', perigo, campo }) {
  return new Promise((resolver) => {
    let resposta = campo ? null : false;
    const entrada = campo ? el('input', { type: 'text', class: 'campo', placeholder: campo, maxlength: '300' }) : null;
    const dlg = el('dialog', { class: 'pergunta' },
      el('h2', { text: titulo }),
      texto ? el('p', { text: texto }) : null,
      entrada,
      el('div', { class: 'linha-botoes' },
        el('button', { class: 'botao', type: 'button', onclick: () => dlg.close() }, nao),
        el('button', { class: 'botao ' + (perigo ? 'botao-perigo' : 'botao-primario'), type: 'button', onclick: () => { resposta = campo ? entrada.value : true; dlg.close(); } }, sim)));
    dlg.addEventListener('close', () => { areaDeAvisos(); dlg.remove(); resolver(resposta); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

// Campo de formulário com rótulo.
export function campo(rotulo, entrada, dica) {
  return el('label', { class: 'campo-grupo' }, el('span', { class: 'rotulo', text: rotulo }), entrada, dica ? el('small', { class: 'dica', text: dica }) : null);
}

// Botão que não deixa clicar duas vezes enquanto trabalha.
export function botao(texto, aoClicar, classe = '') {
  const b = el('button', { class: 'botao ' + classe, type: 'button' }, texto);
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true;
    try { await aoClicar(b); } catch (e) { mostrarErro(e); } finally { b.disabled = false; }
  });
  return b;
}

export function vazio(texto) { return el('p', { class: 'vazio', text: texto }); }
