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
  recibo: '<path d="M7 3h10a1 1 0 0 1 1 1v17l-3-1.800-3 1.800-3-1.800L6 21V4a1 1 0 0 1 1-1z"/><path d="M9.500 8h5M9.500 12h5M9.500 16h2.500"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  baixar: '<path d="M12 4v11"/><path d="M7 10.500l5 5 5-5"/><path d="M5 20h14"/>',
  imprimir: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
  imagem: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M5 17l5-4.500 3.500 3 2.500-2 3.500 3.500"/>',
  certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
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
export function horaLocal() { return new Date(Date.now() + FUSO_MS).toISOString().slice(11, 16); } // "20:27", horário de Brasília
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

// ---------- Cronômetro do cliente (etapa B3)
// Tempo desde o último pagamento confirmado (ou desde o cadastro), pelo relógio do aparelho.
//   com horário:  "há 00:06:32"  ·  "há 1 dia e 00:56:12"   (horas:minutos:segundos, andando ao vivo)
//   só com data:  "hoje"  ·  "há 1 dia"  ·  "há 12 dias"     (pagamento lançado sem hora)
const dois = (n) => String(n).padStart(2, '0');
export function partesDoTempo(iso) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60, total_segundos: s };
}
export function tempoDesde(iso, soData) {
  if (soData) {
    const dia = (t) => Math.floor((t + FUSO_MS) / 86400000);
    const dias = Math.max(0, dia(Date.now()) - dia(new Date(iso).getTime()));
    return dias === 0 ? 'hoje' : `há ${dias} dia${dias === 1 ? '' : 's'}`;
  }
  const t = partesDoTempo(iso);
  const relogio = `${dois(t.horas)}:${dois(t.minutos)}:${dois(t.segundos)}`;
  return t.dias ? `há ${t.dias} dia${t.dias === 1 ? '' : 's'} e ${relogio}` : `há ${relogio}`;
}
function tempoFalado(iso, soData) {
  if (soData) return tempoDesde(iso, true);
  const t = partesDoTempo(iso);
  return `há ${t.dias} dia${t.dias === 1 ? '' : 's'}, ${t.horas} hora${t.horas === 1 ? '' : 's'} e ${t.minutos} minuto${t.minutos === 1 ? '' : 's'}`;
}
// Elemento que mostra o cronômetro e anda sozinho. "contador" é o que a etapa B3 devolve.
export function cronometro(contador, classe = '') {
  const no = el('strong', { class: 'cronometro ' + classe, 'data-desde': contador.desde, 'data-so-data': contador.so_data ? '1' : null,
    title: tempoFalado(contador.desde, contador.so_data), text: tempoDesde(contador.desde, contador.so_data) });
  return no;
}
function andarCronometros() {
  for (const no of document.querySelectorAll('[data-desde]')) {
    const texto = tempoDesde(no.dataset.desde, no.dataset.soData === '1');
    if (no.textContent !== texto) no.textContent = texto;
  }
  // barra "falta X para o aviso" da ficha do cliente
  for (const no of document.querySelectorAll('[data-meta-desde]')) {
    const limite = Number(no.dataset.metaDias) * 86400;
    const passou = Math.max(0, (Date.now() - new Date(no.dataset.metaDesde).getTime()) / 1000);
    no.style.width = Math.min(100, (passou / limite) * 100).toFixed(2) + '%';
  }
}
setInterval(andarCronometros, 1000);

// ---------- Números que mudam "andando" (em vez de trocar de uma vez)
const movimentoReduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ultimoValor = new Map();
export function valorAnimado(chave, centavos, formatar = reais) {
  const no = el('strong', { class: 'ladrilho-valor', text: formatar(centavos) });
  const de = ultimoValor.get(chave);
  ultimoValor.set(chave, centavos);
  if (de === undefined || de === centavos || movimentoReduzido()) return no;
  const inicio = performance.now();
  const dura = 520;
  no.textContent = formatar(de);
  no.classList.add('mudou');
  const passo = (agora) => {
    const p = Math.min(1, (agora - inicio) / dura);
    const suave = 1 - Math.pow(1 - p, 3);
    no.textContent = formatar(Math.round(de + (centavos - de) * suave));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  return no;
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
  setTimeout(() => { no.classList.add('saindo'); setTimeout(() => no.remove(), 220); }, ms || (tipo === 'erro' ? 7000 : 3500));
  return no;
}
// Todo erro aparece com o código da etapa: é ele que diz onde mexer (docs/CODIGOS-DE-ERRO.md).
export function mostrarErro(e) {
  const codigo = e && e.codigo ? ` · código ${e.codigo}` : '';
  avisar(((e && e.message) || 'Algo deu errado.') + codigo, 'erro');
}

// ---------- Folha: janela que sobe por cima da tela. Fechar não altera nada.
// As folhas abertas ficam numa pilha (uma pode abrir outra por cima).
//   chave: identifica o que a folha mostra (ex.: "cliente:ID"). Pedir de novo a mesma chave
//          não empilha outra janela igual: volta para a que já está aberta.
//   viva:  a folha mostra dados que podem mudar por baixo (ficha do cliente, lançamento).
//          Depois de QUALQUER alteração, todas as folhas vivas são remontadas com os dados novos —
//          foi a falta disso que deixava a ficha do cliente com o saldo antigo.
const pilha = [];
export async function remontarFolhas() {
  for (const f of pilha.slice()) {
    if (!f.viva || !pilha.includes(f)) continue;
    try { await f.remontar(); } catch (_) { f.fechar(true); } // o registro pode ter deixado de existir
  }
}
// Fecha todas as janelas de uma vez (ex.: ao sair para outra tela a partir de uma janela).
export function fecharFolhas() { for (const f of pilha.slice().reverse()) f.fechar(true); }
export function abrirFolha(titulo, montar, { larga, chave, viva, classe } = {}) {
  if (chave) {
    const igual = pilha.find((f) => f.chave === chave);
    if (igual) {
      for (const acima of pilha.slice(pilha.indexOf(igual) + 1).reverse()) acima.fechar(true);
      igual.remontar().catch(mostrarErro);
      return igual;
    }
  }
  const corpo = el('div', { class: 'folha-corpo' });
  const rodape = el('footer', { class: 'folha-rodape' });
  const dlg = el('dialog', { class: 'folha' + (larga ? ' folha-larga' : '') + (classe ? ' ' + classe : '') },
    el('header', { class: 'folha-topo' },
      el('h2', { text: titulo }),
      el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Fechar', onclick: () => controle.fechar() }, icone('fechar'))),
    corpo, rodape);
  let fechando = false;
  const controle = {
    corpo, rodape, chave: chave || null, viva: !!viva, aoFechar: null, dialogo: dlg,
    fechar(semAnimar) {
      if (!dlg.open || fechando) return;
      if (semAnimar === true || movimentoReduzido()) { dlg.close(); return; }
      fechando = true;
      dlg.classList.add('saindo');
      setTimeout(() => { if (dlg.open) dlg.close(); }, 170);
    },
    titulo(t) { dlg.querySelector('h2').textContent = t; },
    // Remonta com os dados de agora. Dois pedidos ao mesmo tempo nunca correm juntos:
    // o segundo espera o primeiro e roda mais uma vez depois dele.
    remontar() {
      if (emCurso) { pedeOutra = true; return emCurso; }
      emCurso = (async () => {
        try { do { pedeOutra = false; await montarUmaVez(); } while (pedeOutra); } finally { emCurso = null; }
      })();
      return emCurso;
    },
  };
  let emCurso = null;
  let pedeOutra = false;
  async function montarUmaVez() {
    const novo = el('div', { class: 'folha-corpo' });
    const novoRodape = el('footer', { class: 'folha-rodape' });
    controle.corpo = novo; controle.rodape = novoRodape;
    await montar(novo, controle);
    const antigo = dlg.querySelector('.folha-corpo');
    const rolagem = antigo.scrollTop;
    // o que estava aberto (ex.: "Histórico", "Editar a ficha") continua aberto
    const abertos = [...antigo.querySelectorAll('details')].map((d) => d.open);
    const novos = [...novo.querySelectorAll('details')];
    if (novos.length === abertos.length) novos.forEach((d, i) => { d.open = abertos[i]; });
    antigo.replaceWith(novo);
    dlg.querySelector('.folha-rodape').replaceWith(novoRodape);
    novo.scrollTop = rolagem;
  }
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) controle.fechar(); });
  dlg.addEventListener('cancel', (ev) => { ev.preventDefault(); controle.fechar(); }); // tecla Esc
  dlg.addEventListener('close', () => {
    const i = pilha.indexOf(controle);
    if (i >= 0) pilha.splice(i, 1);
    areaDeAvisos(); dlg.remove();
    if (controle.aoFechar) controle.aoFechar();
  });
  pilha.push(controle);
  document.body.append(dlg);
  dlg.showModal();
  controle.remontar().catch((e) => { mostrarErro(e); controle.fechar(true); });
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
