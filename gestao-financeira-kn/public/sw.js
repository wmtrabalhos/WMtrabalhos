// SERVIÇO DE PÁGINA (instalação no celular)
// Existe por dois motivos: alguns navegadores só oferecem "Instalar aplicativo" quando a página tem um,
// e, sem internet, ele mostra um aviso claro em vez da tela de erro do navegador.
// NÃO guarda telas nem dados no aparelho: tudo continua vindo do servidor, sempre na versão mais nova.
const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Sem internet</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f3f5f8;color:#14212e;font:16px/1.5 system-ui,sans-serif">
<div style="max-width:22rem;padding:2rem;text-align:center"><h1 style="font-size:1.3rem">Sem internet</h1>
<p>A Gestão Financeira KN precisa de conexão para abrir. Confira a internet do aparelho.</p>
<p><a href="/" style="display:inline-block;padding:.7rem 1.4rem;border-radius:999px;background:#1f4e8c;color:#fff;text-decoration:none;font-weight:600">Tentar de novo</a></p></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (ev) => {
  if (ev.request.mode !== 'navigate') return; // só a abertura da página; o resto segue direto para a rede
  ev.respondWith(fetch(ev.request).catch(() => new Response(SEM_INTERNET, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
