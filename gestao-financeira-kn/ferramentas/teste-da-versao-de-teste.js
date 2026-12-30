// FERRAMENTA — confere a versão de teste (a que abre direto no Claude) num navegador de verdade.
// A página é servida daqui mesmo e o "Claude" da página é um substituto escrito neste arquivo, que
// segue o contrato documentado (banco de documentos, guarda de arquivos e leitura). Serve para
// conferir o encaixe: página, roteador dentro da página, guarda e volta dos dados, PDF virando imagem.
// NÃO substitui o teste no Claude de verdade.
//
// Uso:  npm run teste:montar && node ferramentas/teste-da-versao-de-teste.js [pasta-das-fotos]

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const pasta = fileURLToPath(new URL('../versao-de-teste/saida/', import.meta.url));
const amostra = (n) => fileURLToPath(new URL('../testes/amostras/' + n, import.meta.url));
const fotos = process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : null;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };

// ---------- servidor de arquivos + guarda de arquivos de mentira (/_blob/<id>)
const guardados = new Map();
const servidor = createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (caminho.startsWith('/_blob/')) {
    const g = guardados.get(caminho.slice(7));
    if (!g) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': g.tipo }).end(g.bytes); return;
  }
  try {
    const arquivo = join(pasta, normalize(caminho === '/' ? '/index.html' : caminho));
    if (!arquivo.startsWith(pasta)) throw new Error('fora da pasta');
    const bytes = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream' }).end(bytes);
  } catch (_) { res.writeHead(404).end('não achei'); }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const BASE = 'http://127.0.0.1:' + servidor.address().port;

// ---------- o "Claude" de mentira que a página recebe
function claudeDeMentira() {
  const ler = () => JSON.parse(localStorage.getItem('banco-de-mentira') || '{}');
  const gravar = (o) => localStorage.setItem('banco-de-mentira', JSON.stringify(o));
  const SEGMENTO = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
  const conferir = (caminho, par) => {
    const s = caminho.split('/');
    if ((s.length % 2 === 0) !== par || !s.every((x) => SEGMENTO.test(x) && x !== '.' && x !== '..')) throw new TypeError('caminho inválido: ' + caminho);
  };
  const meta = { fromCache: false, hasPendingWrites: false };
  const foto = (id, corpo) => ({ id, exists: corpo !== undefined, data: () => (corpo === undefined ? undefined : Object.freeze(JSON.parse(JSON.stringify(corpo)))), metadata: meta });
  const documento = (caminho) => {
    conferir(caminho, true);
    const id = caminho.split('/').pop();
    return {
      id, path: caminho,
      async get() { return foto(id, ler()[caminho]); },
      async set(dados) {
        if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw { code: 'invalid_argument', message: 'corpo' };
        if (JSON.stringify(dados).length > 256 * 1024) throw { code: 'invalid_argument', message: 'grande demais' };
        const b = ler(); b[caminho] = JSON.parse(JSON.stringify(dados)); gravar(b);
      },
      async delete() { const b = ler(); delete b[caminho]; gravar(b); },
    };
  };
  const colecao = (caminho) => {
    conferir(caminho, false);
    let limite = 1000;
    const q = {
      path: caminho,
      limit(n) { limite = n; return q; },
      doc(id) { return documento(caminho + '/' + id); },
      async get() {
        const b = ler();
        const fundo = caminho.split('/').length + 1;
        const docs = Object.keys(b).filter((k) => k.startsWith(caminho + '/') && k.split('/').length === fundo).sort().slice(0, limite).map((k) => foto(k.split('/').pop(), b[k]));
        return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: meta };
      },
    };
    return q;
  };
  const db = Object.freeze({ doc: documento, collection: colecao });

  const assets = Object.freeze({
    async upload(blob, opcoes) {
      const tipo = (opcoes && opcoes.type) || blob.type;
      if (!['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(tipo)) throw { code: 'unsupported_type', message: tipo };
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binario = ''; for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      const id = await window.__guardar(btoa(binario), tipo);
      return { id, url: '/_blob/' + id, sizeBytes: bytes.length, contentType: tipo };
    },
    async delete() { return { deleted: true }; },
    async list() { return { assets: [], usage: { files: 0, bytes: 0, maxFiles: 1000, maxBytes: 1e9 } }; },
  });

  window.__pedidos = [];
  const respostas = [
    { eh_comprovante: true, tipo: 'pix', situacao: 'efetivado', valor: '800,00', data_pagamento: '2026-12-28', hora_pagamento: '14:30:10',
      recebedor_nome: 'Escritório Exemplo Advocacia', recebedor_documento: '12.345.678/0001-90', recebedor_instituicao: 'Banco Fictício S.A.',
      pagador_nome: 'Maria Teste da Silva', pagador_documento: '***.111.222-**', pagador_instituicao: 'Banco Fictício S.A.',
      id_transacao: 'E00000000202612281730ABCDE012345', observacao: 'Honorários parcela 1', confianca: 'alta', duvida: null },
    { eh_comprovante: true, tipo: 'pix', situacao: 'efetivado', valor: '1.250,00', data_pagamento: '2026-12-26', hora_pagamento: '09:05:00',
      recebedor_nome: 'Escritório Exemplo Advocacia', recebedor_documento: '12.345.678/0001-90', recebedor_instituicao: 'Banco Fictício S.A.',
      pagador_nome: 'Pedro Parente Fictício', pagador_documento: '***.555.666-**', pagador_instituicao: 'Banco Modelo',
      id_transacao: 'E11111111202612261205ZZZZZ987654', observacao: null, confianca: 'alta', duvida: null },
  ];
  const sample = Object.assign(async () => ({ text: 'ok', truncated: false, modelTierApplied: 'default' }), {
    async json(entrada, opcoes) {
      if (typeof entrada !== 'string' || !entrada) throw { code: 'invalid_request', message: 'entrada' };
      const imagens = [].concat((opcoes && opcoes.images) || []);
      if (!imagens.every((b) => b instanceof Blob && ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(b.type))) throw { code: 'image_rejected', message: 'tipo' };
      window.__pedidos.push({ tamanho: entrada.length, imagens: imagens.map((b) => b.type), temCampos: entrada.includes('"id_transacao"') && entrada.includes('"eh_comprovante"') });
      return respostas[Math.min(window.__pedidos.length, respostas.length) - 1];
    },
    async limits() { return { maxPromptBytes: 262144, images: { maxCount: 4, maxInputBytes: 20e6, mediaTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] } }; },
  });
  const tudo = { db, assets, sample };
  window.claude = Object.freeze({ use: async (nome) => tudo[nome] || null });
}

const passos = [];
const ok = (t) => { passos.push(t); console.log('  ok  ' + t); };
if (fotos) await mkdir(fotos, { recursive: true });
const navegador = await chromium.launch();
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', hasTouch: true, isMobile: true });
let n = 0;
await contexto.exposeFunction('__guardar', (base64, tipo) => { const id = 'arquivodementira' + String(++n).padStart(17, '0'); guardados.set(id, { tipo, bytes: Buffer.from(base64, 'base64') }); return id; });
await contexto.addInitScript(claudeDeMentira);
// A biblioteca de PDF vem de um endereço público; aqui ela é entregue a partir de node_modules (mesma versão).
await contexto.route('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/*', async (rota) => {
  const nome = new URL(rota.request().url()).pathname.split('/').pop();
  const corpo = await readFile(fileURLToPath(new URL('../node_modules/pdfjs-dist/build/' + nome, import.meta.url)));
  await rota.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', headers: { 'Access-Control-Allow-Origin': '*' }, body: corpo });
});
const page = await contexto.newPage();
const problemas = [];
page.on('console', (m) => { if (m.type() === 'error') problemas.push('console: ' + m.text()); });
page.on('pageerror', (e) => problemas.push('erro na página: ' + e.message));
const folha = () => page.locator('dialog.folha[open]').last();
const fecharFolha = async () => { await folha().getByRole('button', { name: 'Fechar' }).click(); await page.waitForTimeout(200); };
const irPara = async (nome) => { await page.locator('.nav-baixo a', { hasText: nome }).click(); await page.waitForTimeout(250); };
const foto = async (nome) => { if (!fotos) return; await page.waitForFunction(() => !document.querySelector('.aviso-rapido'), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: fotos + nome + '.png' }); };
async function enviar(arquivo) {
  const [escolha] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Enviar comprovante' }).first().click()]);
  await escolha.setFiles(amostra(arquivo));
}

try {
  await page.goto(BASE + '/');
  await page.getByRole('heading', { name: 'Painel' }).waitFor();
  const faixa = await page.locator('#faixa-teste').innerText();
  assert.match(faixa, /guardados neste artefato/);
  assert.match(faixa, /leitura é feita pelo Claude/);
  ok('abre direto no Painel, sem senha, e avisa onde ficam os dados e quem faz a leitura');

  await irPara('Ajustes');
  await page.getByLabel('Nome que aparece no topo').fill('Escritório Exemplo');
  await page.getByRole('button', { name: 'Adicionar conta' }).click();
  await page.getByPlaceholder('Apelido').fill('Conta do escritório');
  await page.getByPlaceholder('Nome como aparece no comprovante').fill('Escritório Exemplo Advocacia');
  await page.getByPlaceholder('CPF ou CNPJ').fill('12.345.678/0001-90');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.getByText('Ajustes salvos.').waitFor();
  await irPara('Clientes');
  for (const c of [{ nome: 'Maria Teste da Silva', total: '2.400,00' }, { nome: 'João Exemplo Souza', total: '1.800,00' }]) {
    await page.getByRole('button', { name: 'Novo cliente' }).click();
    await folha().getByLabel('Nome do cliente').fill(c.nome);
    await folha().getByLabel('Valor combinado').fill(c.total);
    await folha().getByRole('button', { name: 'Salvar' }).click();
    await page.locator('.linha-cliente', { hasText: c.nome }).waitFor();
  }
  ok('ajustes e clientes gravados');

  // ---- imagem: lida "pelo Claude" e entra amarela com a foto
  await irPara('Painel');
  await enviar('amostra-1-pix-ok.png');
  await folha().getByText('Confira o comprovante e escolha').waitFor();
  await folha().locator('.comprovante img').waitFor();
  assert.match(await folha().locator('h2').innerText(), /800,00/);
  let pedidos = await page.evaluate(() => window.__pedidos);
  assert.equal(pedidos.length, 1);
  assert.ok(pedidos[0].imagens.length >= 1 && pedidos[0].temCampos, 'o pedido de leitura leva a imagem e a lista de campos');
  await foto('teste-1-amarelo');
  await folha().getByRole('button', { name: 'Confirmar pagamento' }).click();
  await folha().locator('.faixa-verde').waitFor();
  await fecharFolha();
  ok(`foto de comprovante: lida pela página (${pedidos[0].imagens.length} imagem(ns) no pedido), entra amarela, confirma e fica verde`);

  // ---- PDF: vira imagem antes de entrar
  await enviar('amostra-4-pix.pdf');
  await folha().getByText('Confira o comprovante e escolha').waitFor();
  await folha().locator('.comprovante img').waitFor();
  assert.match(await folha().locator('h2').innerText(), /1\.250,00/);
  pedidos = await page.evaluate(() => window.__pedidos);
  assert.equal(pedidos.length, 2);
  assert.ok(pedidos[1].imagens.length >= 1 && pedidos[1].imagens.every((t) => t.startsWith('image/')), 'o PDF foi convertido em imagem');
  await foto('teste-2-pdf-virou-imagem');
  await fecharFolha();
  ok('PDF: convertido em imagem, lido e mostrado na tela');

  // ---- os dados voltam depois de recarregar
  const gravados = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('banco-de-mentira'))).map((k) => k.split('/')[0]));
  for (const c of ['gfkn_lancamentos', 'gfkn_clientes', 'gfkn_ajustes', 'gfkn_arquivos', 'gfkn_historico', 'gfkn_blobs']) assert.ok(gravados.includes(c), 'coleção gravada: ' + c);
  assert.equal(guardados.size, 2, 'dois arquivos na guarda de arquivos');
  await page.reload();
  await page.getByRole('heading', { name: 'Painel' }).waitFor();
  await page.getByText('Escritório Exemplo').first().waitFor();
  await irPara('Lançamentos');
  await page.locator('.cartao-lancamento').nth(1).waitFor();
  assert.equal(await page.locator('.cartao-lancamento.estado-verde').count(), 1);
  assert.equal(await page.locator('.cartao-lancamento.estado-amarelo').count(), 1);
  await page.locator('.cartao-lancamento.estado-verde').click();
  await folha().locator('.comprovante img').waitFor();
  assert.ok(await folha().locator('.comprovante img').evaluate((i) => i.complete && i.naturalWidth > 0), 'a imagem guardada abre de novo');
  await fecharFolha();
  await irPara('Clientes');
  await page.locator('.linha-cliente', { hasText: 'Maria Teste da Silva' }).waitFor();
  await foto('teste-3-depois-de-recarregar');
  ok('depois de recarregar: clientes, lançamentos, cores e imagem do comprovante continuam lá');

  assert.deepEqual(problemas, []);
  ok('nenhum erro no console do navegador');
  console.log(`\nTUDO CERTO — ${passos.length} verificações da versão de teste.`);
} catch (e) {
  if (fotos) await page.screenshot({ path: fotos + 'teste-ERRO.png' }).catch(() => {});
  console.error(`\nFALHOU depois de ${passos.length} verificações:\n${e.message}`);
  if (problemas.length) console.error('\nConsole do navegador:\n' + problemas.join('\n'));
  process.exitCode = 1;
} finally {
  await navegador.close();
  servidor.close();
}
