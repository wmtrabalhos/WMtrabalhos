// FERRAMENTA — teste de ponta a ponta: abre a ferramenta num navegador de verdade e faz
// o caminho inteiro como a dona faria, no tamanho de tela de um celular.
// Roda contra o "wrangler dev" (mesmo motor e mesmo banco D1 do Cloudflare, só que no computador),
// com o leitor simulado e os comprovantes fictícios de testes/amostras.
//
// Uso:
//   1) npm run rodar            (em outro terminal; precisa do .dev.vars com LEITOR=simulado)
//   2) node ferramentas/teste-de-ponta-a-ponta.js [pasta-das-fotos]
// O banco local precisa estar vazio (apague a pasta .wrangler antes de rodar de novo).

import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.GFKN_URL || 'http://127.0.0.1:8787';
const fotos = (process.argv[2] || fileURLToPath(new URL('../docs/telas/', import.meta.url))).replace(/\/?$/, '/');
const amostra = (n) => fileURLToPath(new URL('../testes/amostras/' + n, import.meta.url));
const SENHA = 'senha-de-teste-123';

const passos = [];
const ok = (texto) => { passos.push(texto); console.log('  ok  ' + texto); };

await mkdir(fotos, { recursive: true });
const navegador = await chromium.launch();
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', hasTouch: true, isMobile: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' });
const page = await contexto.newPage();
const problemas = [];
let semRede = false; // enquanto o teste desliga a internet de propósito, os erros de rede do console não contam
page.on('console', (m) => { if (m.type() === 'error' && !semRede) problemas.push('console: ' + m.text()); });
page.on('pageerror', (e) => problemas.push('erro na página: ' + e.message));
const foto = async (nome) => {
  // espera os avisos rápidos sumirem para a foto sair limpa
  await page.waitForFunction(() => !document.querySelector('.aviso-rapido'), null, { timeout: 9000 }).catch(() => {});
  await page.waitForTimeout(300); // a janela termina de deslizar
  // nenhuma tela pode mostrar "null", "undefined" ou "NaN" no lugar de um dado
  const lixo = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
    return (alvo.innerText.match(/\b(null|undefined|NaN)\b/g) || []).join(', ');
  });
  if (lixo) throw new Error(`a tela "${nome}" mostra texto que não devia: ${lixo}`);
  await page.screenshot({ path: fotos + nome + '.png' });
};

async function enviar(arquivo) {
  const [escolha] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Enviar comprovante' }).first().click()]);
  await escolha.setFiles(amostra(arquivo));
}
const folha = () => page.locator('dialog.folha[open]').last();
const fecharFolha = async () => { await folha().getByRole('button', { name: 'Fechar' }).click(); await page.waitForTimeout(150); };
const irPara = async (nome) => { await page.locator('.nav-baixo a', { hasText: nome }).click(); await page.waitForTimeout(250); };

try {
  // ---------- D1: primeiro acesso
  await page.goto(BASE + '/');
  await page.getByRole('heading', { name: 'Primeiro acesso' }).waitFor();
  await foto('01-primeiro-acesso');

  // ---------- instalar no celular: manifesto, ícones, serviço de página e passo a passo
  const manifesto = await (await page.request.get(BASE + '/manifest.webmanifest')).json();
  assert.equal(manifesto.display, 'standalone');
  assert.equal(manifesto.start_url, '/');
  const medida = async (caminho) => {
    const r = await page.request.get(BASE + caminho);
    assert.equal(r.status(), 200, caminho);
    const b = await r.body(); // num PNG, largura e altura ficam nos bytes 16 a 23
    return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
  };
  const pngs = manifesto.icons.filter((i) => i.type === 'image/png');
  for (const i of pngs) assert.equal(await medida(i.src), i.sizes, i.src);
  assert.deepEqual(pngs.map((i) => `${i.sizes} ${i.purpose}`).sort(), ['192x192 any', '512x512 any', '512x512 maskable']);
  assert.equal(await medida(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')), '180x180');
  assert.equal(await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then((r) => !!r.active), new Promise((f) => setTimeout(() => f(false), 8000))])), true, 'serviço de página ativo');
  const cdp = await contexto.newCDPSession(page);
  assert.deepEqual((await cdp.send('Page.getAppManifest')).errors, [], 'o navegador leu o manifesto sem erros');
  const impedimentos = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito');
  assert.deepEqual(impedimentos, [], 'o navegador não vê impedimento para instalar');
  await page.locator('details.instalar summary', { hasText: 'Instalar no celular' }).click();
  await page.getByText('Escolha “Adicionar à tela inicial”').waitFor();
  await foto('01b-instalar-no-celular');
  await page.locator('details.instalar summary').click();
  ok('instalar no celular: manifesto e ícones (192, 512, recortável e iPhone 180) servidos, serviço de página ativo, navegador sem impedimento, passo a passo na tela de entrada');
  await page.getByLabel('Chave de instalação').fill('chave-errada');
  await page.getByLabel('Seu nome').fill('Dona Teste');
  await page.getByLabel('Crie uma senha').fill(SENHA);
  await page.getByLabel('Repita a senha').fill(SENHA);
  await page.getByRole('button', { name: 'Criar senha e entrar' }).click();
  await page.getByText('código D1-02').waitFor();
  ok('chave de instalação errada é recusada e o erro mostra o código D1-02');
  await page.getByLabel('Chave de instalação').fill('chave-de-teste-local');
  await page.getByRole('button', { name: 'Criar senha e entrar' }).click();
  await page.getByRole('heading', { name: 'Painel' }).waitFor();
  ok('senha criada; painel aberto');

  // ---------- D2: conta que recebe os pagamentos
  await irPara('Ajustes');
  await page.getByLabel('Nome que aparece no topo').fill('Escritório Exemplo');
  await page.getByRole('button', { name: 'Adicionar conta' }).click();
  await page.getByPlaceholder('Apelido').fill('Conta do escritório');
  await page.getByPlaceholder('Nome como aparece no comprovante').fill('Escritório Exemplo Advocacia');
  await page.getByPlaceholder('CPF ou CNPJ').fill('12.345.678/0001-90');
  await page.locator('h3 .estado-campo.salvo').waitFor(); // grava sozinho: não existe botão "Salvar"
  // trocar de aba logo depois de digitar não pode perder o valor (o prazo "voltava para 30")
  await page.getByLabel('Avisar quando um cliente ficar sem pagar por (dias)').fill('45');
  await irPara('Clientes');
  await irPara('Ajustes');
  assert.equal(await page.getByLabel('Avisar quando um cliente ficar sem pagar por (dias)').inputValue(), '45');
  assert.equal(await page.getByPlaceholder('CPF ou CNPJ').inputValue(), '12.345.678/0001-90');
  await page.getByLabel('Registro profissional').fill('OAB/XX 00.000');
  await page.getByLabel('Cidade').fill('Cidade Exemplo');
  await page.getByLabel('Cidade').blur();
  await page.locator('.campo-grupo', { hasText: 'Cidade' }).locator('.estado-campo.salvo').waitFor();
  ok('Ajustes: cada campo se grava sozinho e continua lá depois de trocar de aba; conta favorecida cadastrada');

  // ---------- B1: clientes
  await irPara('Clientes');
  for (const c of [{ nome: 'Maria Teste da Silva', total: '2.400,00', parcela: '800,00', dia: '10' }, { nome: 'João Exemplo Souza', total: '1.800,00', parcela: '', dia: '' }]) {
    await page.getByRole('button', { name: 'Novo cliente' }).click();
    await folha().getByLabel('Nome do cliente').fill(c.nome);
    await folha().getByLabel('Valor combinado').fill(c.total);
    if (c.parcela) await folha().getByLabel('Parcela').fill(c.parcela);
    if (c.dia) await folha().getByLabel('Dia do vencimento').fill(c.dia);
    await folha().getByRole('button', { name: 'Salvar' }).click();
    await page.getByText('Cliente cadastrado.').last().waitFor();
    await page.locator('.linha-cliente', { hasText: c.nome }).waitFor();
  }
  ok('dois clientes cadastrados');

  // ---------- A: comprovante entra AMARELO
  await irPara('Painel');
  await enviar('amostra-1-pix-ok.png');
  await folha().getByText('Confira o comprovante e escolha').waitFor();
  assert.equal(await folha().locator('.faixa-estado .selo').innerText(), 'A confirmar');
  assert.equal(await folha().locator('select').first().inputValue() !== '', true, 'cliente sugerido');
  await folha().locator('.comprovante img').waitFor();
  await page.waitForTimeout(400);
  await foto('02-lancamento-amarelo');
  ok('comprovante lido entra AMARELO, com a foto, os dados e o cliente sugerido');

  // abrir e fechar sem escolher: continua amarelo
  await fecharFolha();
  const cartao = page.locator('.bloco-fila .cartao-lancamento').first();
  await cartao.waitFor();
  assert.match(await cartao.getAttribute('class'), /estado-amarelo/);
  assert.equal(await page.locator('.ladrilho-verde .ladrilho-valor').innerText(), 'R$ 0,00');
  await foto('03-painel-com-amarelo');
  ok('fechar sem escolher: continua AMARELO e não entra no balanço');

  // confirmar -> VERDE
  await cartao.click();
  await folha().getByRole('button', { name: 'Confirmar pagamento' }).click();
  await folha().locator('.faixa-verde').waitFor();
  assert.equal(await folha().locator('.faixa-estado .selo').innerText(), 'Confirmado');
  await page.waitForTimeout(300);
  await foto('04-lancamento-verde');
  // ---------- A8: recibo do pagamento confirmado
  await folha().getByRole('button', { name: 'Emitir recibo' }).click();
  await folha().locator('.recibo-papel').waitFor();
  assert.match(await folha().locator('h2').innerText(), /Recibo nº 0001\/\d{4}/);
  assert.match(await folha().locator('.recibo-papel').innerText(), /R\$ 800,00 \(oitocentos reais\)/);
  const [baixado] = await Promise.all([page.waitForEvent('download'), folha().getByRole('button', { name: 'Baixar PDF' }).click()]);
  assert.match(baixado.suggestedFilename(), /^recibo-0001-\d{4}\.pdf$/);
  await foto('04b-recibo');
  await fecharFolha();
  await folha().getByRole('button', { name: /Ver recibo nº 0001/ }).waitFor();
  ok('recibo nº 0001 emitido do pagamento confirmado; PDF baixado; a janela do pagamento passa a mostrar o recibo');
  await fecharFolha();
  await page.locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 800,00' }).waitFor();
  ok('"Confirmar pagamento": fica VERDE e entra no balanço (R$ 800,00)');

  // mesmo comprovante de novo: não duplica
  await enviar('amostra-1-pix-ok.png');
  await page.getByText('já tinha sido lançado').waitFor();
  await fecharFolha();
  ok('o mesmo comprovante enviado de novo não vira outro lançamento');

  // pagamento para outra conta -> aviso grave -> negar -> VERMELHO
  await enviar('amostra-2-pix-outra-conta.png');
  await folha().locator('.aviso-grave', { hasText: 'favorecido não é nenhuma das contas' }).waitFor();
  await page.waitForTimeout(300);
  await foto('05-aviso-outra-conta');
  await folha().getByRole('button', { name: 'Negar' }).click();
  await page.locator('dialog.pergunta[open] input').fill('Foi para outra conta');
  await page.locator('dialog.pergunta[open]').getByRole('button', { name: 'Negar' }).click();
  await folha().locator('.faixa-vermelho').waitFor();
  assert.equal(await folha().locator('.faixa-estado .selo').innerText(), 'Negado');
  await page.waitForTimeout(300);
  await foto('06-lancamento-vermelho');
  await fecharFolha();
  ok('pagamento para outra conta: aviso grave; "Negar" deixa VERMELHO, com o motivo');

  // agendamento: aviso grave; ela sai sem decidir
  await enviar('amostra-3-agendamento.png');
  await folha().locator('.aviso-grave', { hasText: 'AGENDAMENTO' }).waitFor();
  await fecharFolha();
  ok('comprovante de agendamento entra com aviso grave e fica amarelo');

  // PDF pago por um terceiro: escolhe o cliente e confirma; a ferramenta passa a lembrar
  await enviar('amostra-4-pix.pdf');
  await folha().getByRole('link', { name: 'Abrir o comprovante (PDF)' }).waitFor();
  assert.equal(await folha().locator('select').first().inputValue(), '', 'pagador desconhecido: sem sugestão');
  await folha().getByRole('button', { name: 'Confirmar pagamento' }).click();
  await page.getByText('código A7-02').waitFor();
  await folha().locator('select').first().selectOption({ label: 'João Exemplo Souza' });
  await folha().getByRole('button', { name: 'Confirmar pagamento' }).click();
  await folha().locator('.faixa-verde').waitFor();
  await fecharFolha();
  ok('PDF pago por terceiro: sem cliente não confirma (código A7-02); com cliente, confirma');

  // ---------- Lançamentos: os três estados na mesma lista
  await irPara('Lançamentos');
  await page.locator('.cartao-lancamento').nth(3).waitFor();
  assert.equal(await page.locator('.cartao-lancamento.estado-verde').count(), 2);
  assert.equal(await page.locator('.cartao-lancamento.estado-vermelho').count(), 1);
  assert.equal(await page.locator('.cartao-lancamento.estado-amarelo').count(), 1);
  await foto('07-lancamentos-tres-cores');
  await page.getByRole('tab', { name: 'Negados' }).click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.cartao-lancamento').count(), 1);
  ok('lista de lançamentos mostra verde, amarelo e vermelho; o negado continua visível');

  // reabrir o negado -> volta para amarelo; negar de novo
  await page.locator('.cartao-lancamento').first().click();
  await folha().getByRole('button', { name: 'Reabrir' }).click();
  await folha().locator('.faixa-amarelo').waitFor();
  await folha().getByRole('button', { name: 'Negar' }).click();
  await page.locator('dialog.pergunta[open]').getByRole('button', { name: 'Negar' }).click();
  await folha().locator('.faixa-vermelho').waitFor();
  await fecharFolha();
  ok('"Reabrir" devolve para amarelo; a decisão pode ser refeita');

  // ---------- A1 manual: dinheiro
  await page.getByRole('button', { name: 'Lançar à mão' }).click();
  await folha().locator('select').first().selectOption({ label: 'Maria Teste da Silva' });
  await folha().getByLabel('Valor (R$)').fill('200');
  await folha().getByRole('button', { name: 'Lançar', exact: true }).click();
  await page.getByText('Pagamento lançado e confirmado.').waitFor();
  ok('pagamento em dinheiro lançado à mão entra confirmado');

  // ---------- C1: saída
  await irPara('Saídas');
  await page.getByRole('button', { name: 'Nova saída' }).click();
  await folha().getByLabel('Descrição').fill('Aluguel da sala');
  await folha().getByLabel('Categoria').selectOption('Aluguel');
  await folha().getByLabel('Valor (R$)').fill('700,00');
  await folha().getByRole('button', { name: 'Salvar' }).click();
  await page.locator('.lista-saidas li', { hasText: 'Aluguel da sala' }).waitFor();
  await foto('08-saidas');
  ok('saída lançada');

  // ---------- C2: painel — 800 + 1.250 + 200 de entradas, 700 de saídas
  await irPara('Painel');
  await page.locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 2.250,00' }).waitFor();
  assert.equal(await page.locator('.ladrilho-forte .ladrilho-valor').first().innerText(), 'R$ 1.550,00');
  await page.locator('.linha-cliente').first().waitFor();
  await foto('09-painel');
  ok('painel: entradas R$ 2.250,00, saídas R$ 700,00, balanço R$ 1.550,00; o amarelo e o vermelho ficam de fora');

  // ---------- B: ficha do cliente — saldo, contador e pagador lembrado
  await irPara('Clientes');
  await foto('10-clientes');
  await page.locator('.linha-cliente', { hasText: 'João Exemplo Souza' }).click();
  await folha().getByText('Quem costuma pagar por este cliente').waitFor();
  await folha().locator('.lista-simples li', { hasText: 'Pedro Parente Fictício' }).waitFor();
  assert.match(await folha().locator('.ladrilho-forte .ladrilho-valor').innerText(), /R\$ 550,00/);
  const relogio = await folha().locator('.cronometro-grande').innerText();
  await page.waitForTimeout(1300);
  assert.notEqual(await folha().locator('.cronometro-grande').innerText(), relogio, 'o cronômetro anda sozinho');
  assert.match(relogio, /^há 00:0\d:\d\d$/, 'o cronômetro zera no clique em Confirmar, não na data do comprovante');
  await foto('11-ficha-do-cliente');
  // negar um pagamento aberto de dentro da ficha: a ficha, por baixo, tem de mostrar o saldo novo
  await folha().locator('.cartao-lancamento.estado-verde').first().click();
  await folha().getByRole('button', { name: 'Reabrir' }).click();
  await folha().locator('.faixa-amarelo').waitFor();
  await folha().getByRole('button', { name: 'Negar' }).click();
  await page.locator('dialog.pergunta[open]').getByRole('button', { name: 'Negar' }).click();
  await folha().locator('.faixa-vermelho').waitFor();
  await fecharFolha();
  await folha().locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 0,00' }).waitFor();
  assert.match(await folha().locator('.ladrilho-forte .ladrilho-valor').innerText(), /R\$ 1\.800,00/);
  // e volta a confirmar, para o resto do roteiro
  await folha().locator('.cartao-lancamento.estado-vermelho').first().click();
  await folha().getByRole('button', { name: 'Reabrir' }).click();
  await folha().getByRole('button', { name: 'Confirmar pagamento' }).click();
  await folha().locator('.faixa-verde').waitFor();
  await fecharFolha();
  await folha().locator('.ladrilho-verde .ladrilho-valor', { hasText: 'R$ 1.250,00' }).waitFor();
  await fecharFolha();
  ok('ficha: R$ 1.250,00 pagos, R$ 550,00 em aberto, cronômetro ao vivo, pagador terceiro lembrado; negar por dentro da ficha zera o "Pago" e confirmar de novo devolve');

  // ---------- D: ocorrências e segurança
  await irPara('Ajustes');
  await page.getByRole('heading', { name: 'Ocorrências' }).scrollIntoViewIfNeeded();
  await foto('12-ajustes');
  await page.getByRole('button', { name: 'Sair deste aparelho' }).click();
  await page.getByRole('heading', { name: 'Entrar' }).waitFor();
  await page.getByLabel('Senha').fill('senha-errada-000');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByText('código D1-05').waitFor();
  await page.getByLabel('Senha').fill(SENHA);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('heading', { name: 'Painel' }).waitFor();
  ok('sair, senha errada (código D1-05) e entrar de novo');

  // ---------- sem internet: aviso claro no lugar da tela de erro do navegador
  await irPara('Ajustes');
  await page.getByRole('heading', { name: 'Aplicativo no celular' }).waitFor();
  await page.locator('.bloco .instalar-passos li').first().waitFor();
  semRede = true;
  await contexto.setOffline(true);
  await page.reload().catch(() => {});
  await page.getByRole('heading', { name: 'Sem internet' }).waitFor();
  await contexto.setOffline(false);
  await page.getByRole('link', { name: 'Tentar de novo' }).click();
  await page.getByRole('heading', { name: 'Painel' }).waitFor();
  semRede = false;
  ok('Ajustes mostra "Aplicativo no celular"; sem internet aparece o aviso "Sem internet" e, com a volta da conexão, a ferramenta reabre');

  // ---------- tela de computador
  const grande = await navegador.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, locale: 'pt-BR', storageState: await contexto.storageState() });
  const pg = await grande.newPage();
  pg.on('console', (m) => { if (m.type() === 'error') problemas.push('console (computador): ' + m.text()); });
  await pg.goto(BASE + '/');
  await pg.locator('.linha-cliente').first().waitFor();
  await pg.screenshot({ path: fotos + '13-painel-no-computador.png' });
  await pg.locator('.bloco-fila .cartao-lancamento').first().click();
  await pg.locator('dialog.folha[open] .comprovante img').waitFor();
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: fotos + '14-decisao-no-computador.png' });
  ok('painel e janela de decisão no tamanho de computador');

  // sem JavaScript com erro e sem bloqueio da política de segurança
  const reais = problemas.filter((p) => !/401|403|400|409|Failed to load resource/.test(p));
  assert.deepEqual(reais, [], 'erros no console do navegador');
  ok('nenhum erro no console do navegador');
  console.log(`\nTUDO CERTO — ${passos.length} verificações. Fotos em ${fotos}`);
} catch (e) {
  await foto('ERRO').catch(() => {});
  console.error('\nFALHOU depois de ' + passos.length + ' verificações:\n' + e.message);
  if (problemas.length) console.error('Console do navegador:\n' + problemas.join('\n'));
  process.exitCode = 1;
} finally {
  await navegador.close();
}
