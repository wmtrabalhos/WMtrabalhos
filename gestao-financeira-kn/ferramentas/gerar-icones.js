// Gera os ícones do aplicativo (PNG) a partir do desenho em public/icone.svg.
// Uso: node ferramentas/gerar-icones.js        (só precisa rodar de novo se o desenho mudar)
//
//   icone-192.png, icone-512.png   ícone comum (cantos arredondados, como o desenho)
//   icone-mascara-512.png          para o Android recortar no formato que quiser: fundo até a borda, desenho menor
//   icone-apple-180.png            para o iPhone: quadrado cheio (o iPhone arredonda sozinho)
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // o mesmo navegador dos testes

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const svg = await readFile(join(pasta, 'icone.svg'), 'utf8');
const miolo = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const fundo = (miolo.match(/<rect[^>]*fill="(#[0-9a-fA-F]{6})"/) || [])[1] || '#14273d';
// desenho sem o canto arredondado, com o fundo indo até a borda
const cheio = (escala) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" fill="${fundo}"/>` +
  `<g transform="translate(96 96) scale(${escala}) translate(-96 -96)">${miolo}</g></svg>`;

const ICONES = [
  ['icone-192.png', 192, svg, true],
  ['icone-512.png', 512, svg, true],
  ['icone-mascara-512.png', 512, cheio(0.78), false],
  ['icone-apple-180.png', 180, cheio(1), false],
];

const navegador = await chromium.launch();
for (const [nome, lado, desenho, transparente] of ICONES) {
  const pagina = await navegador.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: 1 });
  await pagina.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${lado}px;height:${lado}px}</style>${desenho}`);
  await writeFile(join(pasta, nome), await pagina.screenshot({ omitBackground: transparente, clip: { x: 0, y: 0, width: lado, height: lado } }));
  await pagina.close();
  console.log('gerado', nome);
}
await navegador.close();
