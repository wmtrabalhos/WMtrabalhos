// TESTES DA ETAPA A1 — ENTRADA PELO WHATSAPP, com avisos simulados no formato da documentação da Meta.
// (Nenhum aviso real da Meta foi usado: isso só é possível com a conta do escritório configurada.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { criarFerramenta, pixDeTeste, arquivoDeTeste } from './apoio.js';

const SEGREDO = 'segredo-do-app-de-teste';
const CONFIG = { WHATSAPP_TOKEN_VERIFICACAO: 'token-verificacao-teste', WHATSAPP_SEGREDO_APP: SEGREDO, WHATSAPP_TOKEN_ACESSO: 'token-acesso-teste' };
const SECRETARIA = '5511987654321';
const DONA = '5511912345678';

const assinar = (corpo) => 'sha256=' + createHmac('sha256', SEGREDO).update(corpo).digest('hex');

function avisoDe(campo, mensagens) {
  const chave = campo === 'messages' ? 'messages' : 'message_echoes';
  return JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field: campo, value: { messaging_product: 'whatsapp', [chave]: mensagens } }] }] });
}

async function preparar() {
  const f = criarFerramenta({ config: CONFIG });
  await f.instalar();
  await f.pedir('PUT', '/api/ajustes', { whatsapp: { remetentes: [SECRETARIA], numero_dona: DONA } });
  const baixados = [];
  f.estado.arquivos = {};
  f.estado.buscar = async (url, opcoes) => {
    baixados.push(url);
    assert.equal(opcoes.headers.Authorization, 'Bearer token-acesso-teste');
    const u = new URL(url);
    if (u.hostname === 'graph.facebook.com') {
      const id = u.pathname.split('/').pop();
      if (!f.estado.arquivos[id]) return new Response('{}', { status: 404 });
      return new Response(JSON.stringify({ url: 'https://lookaside.fbsbx.com/midia/' + id }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    const bytes = f.estado.arquivos[u.pathname.split('/').pop()];
    return bytes ? new Response(bytes, { status: 200 }) : new Response('', { status: 404 });
  };
  const enviar = (corpo, assinatura) => f.pedir('POST', '/webhook/whatsapp', corpo, { semCabecalho: true, cookie: null, cabecalhos: { 'X-Hub-Signature-256': assinatura === undefined ? assinar(corpo) : assinatura, 'Content-Type': 'application/json' } });
  return { f, baixados, enviar };
}

test('verificação inicial da Meta (GET) devolve o desafio só com o token certo', async () => {
  const { f } = await preparar();
  const ok = await f.pedir('GET', '/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=token-verificacao-teste&hub.challenge=12345', undefined, { cookie: null });
  assert.equal(ok.status, 200);
  assert.equal(new TextDecoder().decode(ok.dados), '12345');
  const ruim = await f.pedir('GET', '/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=12345', undefined, { cookie: null });
  assert.equal(ruim.status, 403);
  assert.equal(ruim.dados.erro.codigo, 'A1-10');
});

test('aviso sem assinatura válida é recusado; sem configuração responde A1-12', async () => {
  const { enviar } = await preparar();
  const corpo = avisoDe('messages', []);
  assert.equal((await enviar(corpo, 'sha256=' + '0'.repeat(64))).dados.erro.codigo, 'A1-11');
  assert.equal((await enviar(corpo, '')).dados.erro.codigo, 'A1-11');
  assert.equal((await enviar('{"object":"outra coisa"}')).dados.erro.codigo, 'A1-14');
  const semConfig = criarFerramenta();
  assert.equal((await semConfig.pedir('POST', '/webhook/whatsapp', corpo, { semCabecalho: true })).dados.erro.codigo, 'A1-12');
});

test('foto enviada pela secretária vira lançamento amarelo; aviso repetido não duplica', async () => {
  const { f, enviar, baixados } = await preparar();
  f.estado.arquivos.MIDIA1 = arquivoDeTeste(pixDeTeste());
  const corpo = avisoDe('messages', [{ from: SECRETARIA, id: 'wamid.TESTE1', timestamp: '1798650000', type: 'image', image: { id: 'MIDIA1', mime_type: 'image/jpeg', sha256: 'x', caption: 'Pagamento de dezembro' } }]);
  const r = await enviar(corpo);
  assert.equal(r.status, 200);
  assert.equal(r.dados.aceitas, 1);
  let lista = (await f.pedir('GET', '/api/lancamentos')).dados;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].estado, 'amarelo');
  assert.equal(lista[0].origem, 'whatsapp');
  assert.equal(lista[0].remetente, SECRETARIA);
  assert.equal(lista[0].legenda, 'Pagamento de dezembro');
  assert.equal(lista[0].valor_centavos, 80000);
  assert.deepEqual(baixados, ['https://graph.facebook.com/v23.0/MIDIA1', 'https://lookaside.fbsbx.com/midia/MIDIA1']);

  // a Meta repete o aviso: nada novo é criado nem baixado
  await enviar(corpo);
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 1);
  assert.equal(baixados.length, 2);
  const entradas = (await f.pedir('GET', '/api/entradas')).dados;
  assert.equal(entradas.length, 1);
  assert.equal(entradas[0].estado, 'lancada');
});

test('mensagens de clientes e de números não autorizados são ignoradas sem baixar nada', async () => {
  const { f, enviar, baixados } = await preparar();
  f.estado.arquivos.MIDIA2 = arquivoDeTeste(pixDeTeste());
  const r = await enviar(avisoDe('messages', [
    { from: '5511900001111', id: 'wamid.CLIENTE', timestamp: '1798650000', type: 'image', image: { id: 'MIDIA2', mime_type: 'image/jpeg' } },
    { from: SECRETARIA, id: 'wamid.AUDIO', timestamp: '1798650000', type: 'audio', audio: { id: 'A1', mime_type: 'audio/ogg' } },
    { from: SECRETARIA, id: 'wamid.DOCX', timestamp: '1798650000', type: 'document', document: { id: 'D1', mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' } },
  ]));
  assert.equal(r.dados.aceitas, 0);
  assert.equal(baixados.length, 0);
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 0);
});

test('coexistência: só o que o escritório envia PARA o número da dona é lido', async () => {
  const { f, enviar } = await preparar();
  f.estado.arquivos.PDF1 = arquivoDeTeste(pixDeTeste(), 'pdf');
  f.estado.arquivos.PDF2 = arquivoDeTeste(pixDeTeste({ id_transacao: 'E00000000202612281730BBBBBBBBBB1' }), 'pdf');
  const r = await enviar(avisoDe('smb_message_echoes', [
    { from: '5511933334444', to: DONA, id: 'wamid.ECO1', timestamp: '1798650000', type: 'document', document: { id: 'PDF1', mime_type: 'application/pdf', filename: 'comprovante.pdf' } },
    { from: '5511933334444', to: '5511900001111', id: 'wamid.ECO2', timestamp: '1798650000', type: 'document', document: { id: 'PDF2', mime_type: 'application/pdf', filename: 'contrato.pdf' } },
  ]));
  assert.equal(r.dados.aceitas, 1);
  const lista = (await f.pedir('GET', '/api/lancamentos')).dados;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].remetente, 'aplicativo do escritório');
});

test('nota de texto "dinheiro 500 Nome" vira lançamento; conversa comum é descartada', async () => {
  const { f, enviar } = await preparar();
  await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1000' });
  await enviar(avisoDe('messages', [
    { from: SECRETARIA, id: 'wamid.NOTA1', timestamp: '1798650000', type: 'text', text: { body: 'dinheiro 500 Maria Teste da Silva' } },
    { from: SECRETARIA, id: 'wamid.NOTA2', timestamp: '1798650000', type: 'text', text: { body: 'bom dia, tudo bem?' } },
  ]));
  const lista = (await f.pedir('GET', '/api/lancamentos')).dados;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].tipo, 'dinheiro');
  assert.equal(lista[0].valor_centavos, 50000);
  assert.equal(lista[0].data_local, '2026-12-30'); // nota sem data: vale o dia em que chegou
  assert.equal(lista[0].cliente_nome, 'Maria Teste da Silva');
  const entradas = (await f.pedir('GET', '/api/entradas')).dados;
  assert.equal(entradas.find((e) => e.id === 'wamid.NOTA2').estado, 'descartada');
});

test('foto que não é comprovante é descartada e apagada; download que falha fica registrado e pode ser refeito', async () => {
  const { f, enviar } = await preparar();
  f.estado.arquivos.FOTO = arquivoDeTeste(null); // o leitor simulado responde "não é comprovante"
  await enviar(avisoDe('messages', [
    { from: SECRETARIA, id: 'wamid.FOTO', timestamp: '1798650000', type: 'image', image: { id: 'FOTO', mime_type: 'image/jpeg' } },
    { from: SECRETARIA, id: 'wamid.SUMIU', timestamp: '1798650000', type: 'image', image: { id: 'SUMIU', mime_type: 'image/jpeg' } },
  ]));
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 0);
  assert.equal((await f.gaveta.listar('arquivos')).length, 0);
  let entradas = (await f.pedir('GET', '/api/entradas')).dados;
  assert.equal(entradas.find((e) => e.id === 'wamid.FOTO').estado, 'descartada');
  const falhou = entradas.find((e) => e.id === 'wamid.SUMIU');
  assert.equal(falhou.estado, 'erro');
  assert.equal(falhou.codigo, 'A1-13');
  assert.equal((await f.pedir('GET', '/api/ocorrencias')).dados[0].codigo, 'A1-13');

  // a mídia volta a existir: reprocessar cria o lançamento
  f.estado.arquivos.SUMIU = arquivoDeTeste(pixDeTeste());
  const re = await f.pedir('POST', '/api/entradas/wamid.SUMIU/reprocessar');
  assert.equal(re.dados.estado, 'lancada');
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 1);
});

test('endereço de mídia fora da Meta nunca é baixado', async () => {
  const { f, enviar, baixados } = await preparar();
  f.estado.arquivos.M9 = arquivoDeTeste(pixDeTeste());
  await enviar(avisoDe('messages', [{ from: SECRETARIA, id: 'wamid.URL', timestamp: '1798650000', type: 'image', image: { id: 'M9', mime_type: 'image/jpeg', url: 'https://site-estranho.example/arquivo' } }]));
  assert.ok(!baixados.some((u) => u.includes('site-estranho')));
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 1); // baixou pelo caminho oficial
});
