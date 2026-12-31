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
  // downloads: guarda o que a página pediu para baixar (nome, tamanho e os primeiros bytes)
  window.__baixados = [];
  const downloads = Object.freeze({
    async save({ filename, data }) {
      const bytes = new Uint8Array(await new Blob([data]).arrayBuffer());
      window.__baixados.push({ nome: filename, tamanho: bytes.length, inicio: String.fromCharCode(...bytes.slice(0, 5)) });
    },
  });
  const tudo = { db, assets, sample, downloads };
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
await contexto.grantPermissions(['clipboard-read', 'clipboard-write']);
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
  await page.locator('h3 .estado-campo.salvo').waitFor(); // a conta se grava sozinha: não existe botão "Salvar"
  assert.equal(await page.getByRole('button', { name: 'Salvar', exact: true }).count(), 0);
  // O caso relatado no teste: digitar 3 dias e trocar de aba na mesma hora, sem clicar em mais nada
  await page.getByLabel('Avisar quando um cliente ficar sem pagar por (dias)').fill('3');
  await irPara('Clientes');
  await irPara('Ajustes');
  assert.equal(await page.getByLabel('Avisar quando um cliente ficar sem pagar por (dias)').inputValue(), '3');
  assert.equal(await page.getByLabel('Nome que aparece no topo').inputValue(), 'Escritório Exemplo');
  assert.equal(await page.getByPlaceholder('CPF ou CNPJ').inputValue(), '12.345.678/0001-90');
  await page.getByLabel('Quem assina o recibo').fill('Dra. Exemplo de Teste');
  await page.getByLabel('Registro profissional').fill('OAB/XX 00.000');
  await page.getByLabel('Cidade').fill('Cidade Exemplo');
  await page.getByLabel('Cidade').blur();
  await page.locator('.campo-grupo', { hasText: 'Cidade' }).locator('.estado-campo.salvo').waitFor();
  assert.equal(await page.locator('details.instalar').count(), 0, 'dentro do Claude não há "Instalar no celular"');
  ok('ajustes: cada campo se grava sozinho; "3 dias" continua 3 depois de trocar de aba e voltar');
  await irPara('Clientes');
  for (const c of [{ nome: 'Maria Teste da Silva', total: '2.400,00' }, { nome: 'João Exemplo Souza', total: '1.800,00' }]) {
    await page.getByRole('button', { name: 'Novo cliente' }).click();
    await folha().getByLabel('Nome do cliente').fill(c.nome);
    await folha().getByLabel('Valor combinado').fill(c.total);
    await folha().getByRole('button', { name: 'Salvar' }).click();
    await page.locator('.linha-cliente', { hasText: c.nome }).waitFor();
  }
  ok('clientes gravados');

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

  // ---- recibo: emitir, copiar o texto, baixar em PDF e em imagem
  await page.locator('.linha-cliente', { hasText: 'Maria Teste da Silva' }).click();
  await folha().locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 800,00' }).waitFor();
  const antes = await folha().locator('.cronometro-grande').innerText();
  await page.waitForTimeout(1300);
  assert.notEqual(await folha().locator('.cronometro-grande').innerText(), antes, 'o cronômetro anda sozinho, segundo a segundo');
  // o comprovante é de 28/12 e foi confirmado agora há pouco: o cronômetro parte do clique em Confirmar
  assert.match(antes, /^há 00:0\d:\d\d$/, 'o cronômetro zera no clique em Confirmar, não na data do comprovante');
  await folha().getByText('O cronômetro zera a cada clique em “Confirmar pagamento”.').waitFor();
  await foto('teste-4-ficha-do-cliente');
  ok(`ficha do cliente: cronômetro ao vivo ("${antes}"), zerado no clique em Confirmar (o comprovante é de dias antes)`);

  await folha().locator('.cartao-lancamento.estado-verde').click();
  await folha().getByRole('button', { name: 'Emitir recibo' }).click();
  await folha().locator('.recibo-papel').waitFor();
  assert.match(await folha().locator('h2').innerText(), /Recibo nº 0001\/2026/);
  const papel = await folha().locator('.recibo-papel').innerText();
  assert.match(papel, /Dra\. Exemplo de Teste/);
  assert.match(papel, /OAB\/XX 00\.000/);
  assert.match(papel, /Maria Teste da Silva/);
  assert.match(papel, /R\$ 800,00 \(oitocentos reais\)/);
  assert.match(papel, /Cidade Exemplo, /);
  assert.equal(await folha().getByRole('button', { name: 'Imprimir' }).count(), 0, 'no artefato não há impressão');
  await folha().getByRole('button', { name: 'Copiar texto' }).click();
  await page.getByText('Texto do recibo copiado').waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /RECIBO Nº 0001\/2026[\s\S]*oitocentos reais/);
  await folha().getByRole('button', { name: 'Baixar PDF' }).click();
  await folha().getByRole('button', { name: 'Baixar imagem' }).click();
  await page.waitForFunction(() => window.__baixados.length === 2);
  const baixados = await page.evaluate(() => window.__baixados);
  assert.equal(baixados[0].nome, 'recibo-0001-2026.pdf');
  assert.equal(baixados[0].inicio, '%PDF-');
  assert.ok(baixados[0].tamanho > 20000, 'o PDF leva a imagem do recibo');
  assert.equal(baixados[1].nome, 'recibo-0001-2026.png');
  assert.equal(baixados[1].inicio.slice(1, 4), 'PNG');
  await foto('teste-5-recibo');
  await fecharFolha();
  await folha().getByRole('button', { name: 'Ver recibo nº 0001/2026' }).waitFor(); // a janela de baixo já sabe do recibo
  ok('recibo nº 0001/2026: papel na tela, texto copiado, PDF e imagem entregues ao download');

  // ---- o caso relatado: negar um pagamento aberto de dentro da ficha do cliente tem de zerar o "Pago" da ficha
  await folha().getByRole('button', { name: 'Reabrir' }).click();
  await page.locator('dialog.pergunta[open]').getByText('Reabrir anula o recibo').waitFor();
  await page.locator('dialog.pergunta[open]').getByRole('button', { name: 'Reabrir e anular o recibo' }).click();
  await folha().locator('.faixa-amarelo').waitFor();
  await folha().getByRole('button', { name: 'Negar' }).click();
  await page.locator('dialog.pergunta[open]').getByRole('button', { name: 'Negar' }).click();
  await folha().locator('.faixa-vermelho').waitFor();
  await fecharFolha();
  assert.match(await folha().locator('h2').innerText(), /Maria Teste da Silva/); // voltou para a ficha, que estava por baixo
  await folha().locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 0,00' }).waitFor();
  assert.match(await folha().locator('.ladrilho-forte .ladrilho-valor').innerText(), /R\$ 2\.400,00/);
  assert.equal(await folha().locator('.cartao-lancamento.estado-vermelho').count(), 1);
  assert.equal(await folha().locator('.cartao-lancamento.estado-verde').count(), 0);
  assert.match(await folha().locator('.contador-rotulo').innerText(), /Nenhum pagamento confirmado/);
  await foto('teste-6-ficha-depois-de-negar');
  ok('negar o pagamento por dentro da ficha: a ficha por baixo passa a mostrar Pago R$ 0,00 e Em aberto R$ 2.400,00');

  // ---- lançar à mão com a hora de agora: o cronômetro começa do zero
  await folha().getByRole('button', { name: 'Lançar pagamento' }).click();
  assert.match(await folha().getByLabel('Hora').inputValue(), /^\d\d:\d\d$/);
  await folha().getByLabel('Valor (R$)').fill('300');
  await folha().getByRole('button', { name: 'Lançar', exact: true }).click();
  await folha().locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 300,00' }).waitFor();
  assert.match(await folha().locator('.cronometro-grande').innerText(), /^há 00:0\d:\d\d$/);
  await fecharFolha();
  await page.locator('.linha-cliente', { hasText: 'Maria Teste da Silva' }).locator('.cronometro').waitFor();
  ok('lançado à mão agora: o saldo sobe na ficha e o cronômetro recomeça do zero');

  // ---- fotos para conferir o visual (só quando a pasta das fotos foi pedida): celular e computador
  if (fotos) {
    await irPara('Painel');
    await page.locator('.ladrilho-clicavel').first().waitFor();
    await foto('teste-7-painel');
    await page.locator('.ladrilho-clicavel', { hasText: 'Entradas confirmadas' }).click();
    await page.getByRole('heading', { name: 'Lançamentos' }).waitFor();
    assert.equal(await page.locator('.cartao-lancamento').count(), await page.locator('.cartao-lancamento.estado-verde').count(), 'o ladrilho de entradas abre a lista só com os confirmados');
    await irPara('Ajustes');
    await foto('teste-8-ajustes');
    const grande = await navegador.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', storageState: await contexto.storageState() });
    await grande.addInitScript(claudeDeMentira);
    const tela = await grande.newPage();
    tela.on('pageerror', (e) => problemas.push('erro na página (computador): ' + e.message));
    await tela.goto(BASE + '/');
    await tela.locator('.ladrilho-clicavel').first().waitFor();
    await tela.waitForTimeout(700);
    await tela.screenshot({ path: fotos + 'teste-9-computador-painel.png' });
    await tela.locator('.linha-cliente', { hasText: 'Maria Teste da Silva' }).first().click();
    await tela.locator('dialog.folha[open] .cronometro-grande').waitFor();
    await tela.waitForTimeout(500);
    await tela.screenshot({ path: fotos + 'teste-10-computador-ficha.png' });
    await tela.locator('dialog.folha[open] .cartao-lancamento.estado-verde').first().click();
    await tela.locator('dialog.folha[open]').last().getByRole('button', { name: 'Emitir recibo' }).click();
    await tela.locator('.recibo-papel').waitFor();
    await tela.waitForTimeout(500);
    await tela.screenshot({ path: fotos + 'teste-11-computador-recibo.png' });
    await grande.close();
  }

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
