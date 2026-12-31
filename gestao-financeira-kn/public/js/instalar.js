// PAINEL — instalar na tela inicial do celular (ou como aplicativo no computador).
// A ferramenta é uma página; "instalar" cria o ícone e abre em tela cheia, sem a barra do navegador.
// Só vale na versão hospedada (endereço próprio, com https). Na versão de teste dentro do Claude não há instalação.
//
//   Android (Chrome): o navegador avisa que dá para instalar -> mostramos o botão "Instalar agora".
//   iPhone (Safari):  não há botão; a pessoa usa Compartilhar -> "Adicionar à Tela de Início". Mostramos o passo a passo.
import { el, icone, botao, juntar, avisar } from './ui.js';
import { consegue } from './api.js';

let convite = null;           // o convite de instalação que o navegador entrega (Android e computador)
const ouvintes = new Set();   // blocos na tela que mudam quando o convite chega ou a instalação termina

window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); convite = ev; ouvintes.forEach((f) => f()); });
window.addEventListener('appinstalled', () => { convite = null; ouvintes.forEach((f) => f()); });

export function instalado() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function aparelho() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return 'computador';
}

// Liga o serviço de página (public/sw.js). Chamado uma vez, quando a ferramenta abre.
export function registrarServico() {
  if (!consegue('instalar') || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => { /* sem o serviço a ferramenta funciona igual */ });
}

const PASSOS = {
  iphone: ['Abra este endereço no Safari.', 'Toque no botão Compartilhar (o quadrado com a seta para cima).', 'Escolha “Adicionar à Tela de Início” e confirme em “Adicionar”.'],
  android: ['Abra este endereço no Chrome.', 'Toque nos três pontinhos, no alto à direita.', 'Escolha “Adicionar à tela inicial” (ou “Instalar aplicativo”) e confirme.'],
  computador: ['No Chrome ou no Edge, clique no ícone de instalar que aparece no fim da barra de endereço.', 'Ou abra o menu do navegador e escolha “Instalar Gestão Financeira KN”.'],
};

// Bloco "Instalar no celular". Devolve null onde não há instalação (versão de teste dentro do Claude).
export function blocoInstalar({ aberto = false } = {}) {
  if (!consegue('instalar')) return null;
  const corpo = el('div', { class: 'instalar-corpo' });
  const desenhar = () => {
    corpo.replaceChildren();
    if (instalado()) {
      juntar(corpo, el('p', { class: 'instalar-pronto' }, icone('certo'), el('span', { text: 'Você está usando a ferramenta instalada neste aparelho.' })));
      return;
    }
    const qual = aparelho();
    if (convite) {
      juntar(corpo, el('p', { text: 'O ícone vai para a tela inicial e a ferramenta abre em tela cheia, como um aplicativo.' }),
        botao('Instalar agora', async () => {
          const c = convite;
          if (!c) return;
          c.prompt();
          const { outcome } = await c.userChoice;
          if (outcome === 'accepted') avisar('Instalado. Procure o ícone “Financeiro KN” na tela inicial.');
          convite = null; desenhar();
        }, 'botao-primario'));
    }
    juntar(corpo,
      el('p', { class: 'instalar-titulo', text: convite ? 'Se o botão não funcionar:' : qual === 'iphone' ? 'No iPhone:' : qual === 'android' ? 'No Android:' : 'No computador:' }),
      el('ol', { class: 'instalar-passos' }, PASSOS[qual].map((t) => el('li', { text: t }))),
      qual === 'computador' ? el('p', { class: 'dica', text: 'No celular: abra este mesmo endereço no navegador do aparelho e volte a esta tela para ver o passo a passo.' }) : null,
      el('p', { class: 'dica', text: 'Depois de instalar, entre com a mesma senha. Os dados ficam no servidor: o que aparece no celular é o mesmo do computador.' }));
  };
  ouvintes.add(desenhar);
  desenhar();
  return el('details', { class: 'instalar', open: !!aberto },
    el('summary', {}, icone('baixar'), el('span', { text: instalado() ? 'Aplicativo instalado' : 'Instalar no celular' })),
    corpo);
}
