// TESTES — etapa A8 (recibo), contador com e sem horário (B2/B3), "vence hoje" e
// ajustes gravados campo a campo (D2). Todos os nomes, documentos e valores são fictícios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarFerramenta, pixDeTeste } from './apoio.js';
import { porExtenso, inteiroPorExtenso } from '../src/base/extenso.js';
import { proximoVencimento, dataPorExtenso } from '../src/base/datas.js';

test('extenso: valores como se escreve em recibo', () => {
  assert.equal(porExtenso(34000), 'trezentos e quarenta reais');
  assert.equal(porExtenso(100), 'um real');
  assert.equal(porExtenso(1), 'um centavo');
  assert.equal(porExtenso(50), 'cinquenta centavos');
  assert.equal(porExtenso(250), 'dois reais e cinquenta centavos');
  assert.equal(porExtenso(10000), 'cem reais');
  assert.equal(porExtenso(10100), 'cento e um reais');
  assert.equal(porExtenso(100000), 'mil reais');
  assert.equal(porExtenso(120000), 'mil e duzentos reais');
  assert.equal(porExtenso(123456), 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos');
  assert.equal(porExtenso(100500), 'mil e cinco reais');
  assert.equal(porExtenso(2100000), 'vinte e um mil reais');
  assert.equal(porExtenso(100000000), 'um milhão de reais');
  assert.equal(porExtenso(250000000), 'dois milhões e quinhentos mil reais');
  assert.equal(porExtenso(123456789), 'um milhão, duzentos e trinta e quatro mil quinhentos e sessenta e sete reais e oitenta e nove centavos');
  assert.equal(porExtenso(1600), 'dezesseis reais');
  assert.equal(inteiroPorExtenso(0), 'zero');
  assert.equal(dataPorExtenso('2026-12-30'), '30 de dezembro de 2026');
  assert.equal(dataPorExtenso('2027-01-01'), '1º de janeiro de 2027');
});

test('A8: recibo só de pagamento confirmado; número fixo, segunda via, anulação ao reabrir', async () => {
  const f = criarFerramenta({ agora: '2026-12-30T15:00:00Z' });
  await f.instalar();
  const cliente = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1.000,00', assunto: 'aposentadoria', documento: '333.111.222-44' });
  await f.pedir('PUT', '/api/ajustes', { recibo: { emitente_nome: 'Dra. Exemplo de Teste', emitente_registro: 'OAB/XX 00.000', cidade: 'Cidade Exemplo' } });

  // amarelo: ainda não pode
  const envio = (await f.enviarArquivo(pixDeTeste({ valor: '340,00' }))).dados.lancamento;
  let r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, {});
  assert.equal(r.dados.erro.codigo, 'A8-01');

  // confirma e emite
  await f.pedir('POST', `/api/lancamentos/${envio.id}/confirmar`, { cliente_id: cliente.id });
  r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, {});
  assert.equal(r.status, 200);
  const recibo = r.dados;
  assert.equal(recibo.numero, '0001/2026');
  assert.equal(recibo.valor_formatado, 'R$ 340,00');
  assert.equal(recibo.valor_extenso, 'trezentos e quarenta reais');
  assert.equal(recibo.cliente.nome, 'Maria Teste da Silva');
  assert.equal(recibo.cliente.documento, '***.111.222-**'); // CPF do cliente continua mascarado
  assert.equal(recibo.referente, 'honorários advocatícios (aposentadoria)');
  assert.equal(recibo.emitente.nome, 'Dra. Exemplo de Teste');
  assert.equal(recibo.local_e_data, 'Cidade Exemplo, 30 de dezembro de 2026');
  assert.equal(recibo.data_pagamento, '28/12/2026');
  assert.equal(recibo.forma, 'Pix');
  assert.equal(recibo.pago_por, null); // quem pagou é a própria cliente
  assert.deepEqual(recibo.saldo, { combinado: 'R$ 1.000,00', pago: 'R$ 340,00', em_aberto: 'R$ 660,00', quitado: false });
  assert.match(recibo.texto, /RECIBO Nº 0001\/2026/);
  assert.match(recibo.texto, /declara ter recebido de Maria Teste da Silva/);
  assert.match(recibo.texto, /R\$ 340,00 \(trezentos e quarenta reais\)/);
  assert.match(recibo.texto, /OAB\/XX 00\.000/);

  // segunda via: mesmo número, nada novo no histórico
  f.avancar(3600 * 1000);
  r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, {});
  assert.equal(r.dados.numero, '0001/2026');
  assert.equal(r.dados.emitido_em, recibo.emitido_em);
  let detalhe = (await f.pedir('GET', '/api/lancamentos/' + envio.id)).dados;
  assert.equal(detalhe.historico.filter((h) => h.acao === 'emitiu_recibo').length, 1);
  assert.equal(detalhe.lancamento.recibo.numero, '0001/2026');

  // "referente a" trocado só neste recibo; vazio volta ao padrão
  r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, { referente: 'entrada dos honorários' });
  assert.equal(r.dados.referente, 'entrada dos honorários');
  assert.equal(r.dados.numero, '0001/2026');
  r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, { referente: '' });
  assert.equal(r.dados.referente, 'honorários advocatícios (aposentadoria)');

  // outro pagamento ganha o número seguinte; quem pagou foi outra pessoa
  const outro = (await f.enviarArquivo(pixDeTeste({ valor: '100,00', id_transacao: 'E00000000202612281731ABCDE099999', pagador_nome: 'José Parente de Teste', pagador_documento: '***.999.888-**' }))).dados.lancamento;
  await f.pedir('POST', `/api/lancamentos/${outro.id}/confirmar`, { cliente_id: cliente.id });
  r = await f.pedir('POST', `/api/lancamentos/${outro.id}/recibo`, {});
  assert.equal(r.dados.numero, '0002/2026');
  assert.equal(r.dados.pago_por, 'José Parente de Teste');
  assert.match(r.dados.texto, /por Pix\. Quem pagou: José Parente de Teste\./);
  assert.equal(r.dados.saldo.pago, 'R$ 440,00');

  // reabrir anula o recibo; enquanto amarelo não emite; confirmando de novo volta o MESMO número
  await f.pedir('POST', `/api/lancamentos/${envio.id}/reabrir`);
  detalhe = (await f.pedir('GET', '/api/lancamentos/' + envio.id)).dados;
  assert.ok(detalhe.lancamento.recibo.anulado_em);
  assert.equal((await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, {})).dados.erro.codigo, 'A8-01');
  await f.pedir('POST', `/api/lancamentos/${envio.id}/confirmar`, { cliente_id: cliente.id });
  r = await f.pedir('POST', `/api/lancamentos/${envio.id}/recibo`, {});
  assert.equal(r.dados.numero, '0001/2026');
  detalhe = (await f.pedir('GET', '/api/lancamentos/' + envio.id)).dados;
  assert.equal(detalhe.lancamento.recibo.anulado_em, null);

  // ano novo: a numeração recomeça
  await f.irPara('2027-01-05T15:00:00Z');
  const manual = (await f.pedir('POST', '/api/lancamentos/manual', { valor: '50', data: '2027-01-05', cliente_id: cliente.id, ja_confirmado: true, observacao: 'Parcela 3/3' })).dados.lancamento;
  r = await f.pedir('POST', `/api/lancamentos/${manual.id}/recibo`, {});
  assert.equal(r.dados.numero, '0001/2027');
  assert.equal(r.dados.referente, 'honorários advocatícios (aposentadoria) — Parcela 3/3');
  assert.equal(r.dados.forma, 'Dinheiro');
  assert.match(r.dados.texto, /Pagamento feito em 05\/01\/2027, em dinheiro\./);
});

test('A8: sem dados de quem assina, usa o nome do escritório; saldo pode ser escondido', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const cliente = await f.criarCliente({ nome: 'João Exemplo Souza', valor_combinado: '500' });
  const l = (await f.pedir('POST', '/api/lancamentos/manual', { valor: '500', data: '2026-12-30', cliente_id: cliente.id, ja_confirmado: true })).dados.lancamento;
  let r = (await f.pedir('POST', `/api/lancamentos/${l.id}/recibo`, {})).dados;
  assert.equal(r.emitente.nome, 'Escritório Exemplo');
  assert.equal(r.local_e_data, '30 de dezembro de 2026');
  assert.equal(r.saldo.quitado, true);
  assert.match(r.texto, /Contrato quitado/);
  await f.pedir('PUT', '/api/ajustes', { recibo: { mostrar_saldo: false } });
  r = (await f.pedir('POST', `/api/lancamentos/${l.id}/recibo`, {})).dados;
  assert.equal(r.saldo, null);
});

test('B2/B3: o cronômetro zera no clique em Confirmar, e não na hora do pagamento', async () => {
  const f = criarFerramenta({ agora: '2026-12-30T23:28:00Z' }); // 20h28 em Brasília
  await f.instalar();
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1.000,00' });
  const ficha = async () => (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  const relogio = (s) => [s.contador.dias, s.contador.horas, s.contador.minutos];

  // comprovante de um Pix feito na véspera (29/12 às 19h29) entra em amarelo: o cronômetro não muda
  const pix = (await f.pedir('POST', '/api/lancamentos/manual', { valor: '340', data: '2026-12-29', hora: '19:29', tipo: 'pix', cliente_id: c.id })).dados.lancamento;
  assert.equal(pix.estado, 'amarelo');
  let s = await ficha();
  assert.equal(s.contador.sem_pagamento, true);
  assert.equal(s.contador.desde, s.criado_em);

  // confirmado uma hora depois: zero, mesmo com o pagamento sendo do dia anterior (o caso relatado no teste)
  f.relogio.agora = new Date('2026-12-31T00:25:00Z');
  assert.equal((await f.pedir('POST', `/api/lancamentos/${pix.id}/confirmar`, {})).status, 200);
  s = await ficha();
  assert.equal(s.contador.sem_pagamento, false);
  assert.equal(s.contador.desde, '2026-12-31T00:25:00.000Z');
  assert.deepEqual(relogio(s), [0, 0, 0]);
  assert.equal(s.ultimo_pagamento_em, '2026-12-29T22:29:00.000Z'); // a data do pagamento continua guardada
  f.relogio.agora = new Date('2026-12-31T02:21:00Z');
  assert.deepEqual(relogio(await ficha()), [0, 1, 56]);

  // outro pagamento, antigo e sem hora, lançado à mão já confirmado: zera de novo
  f.relogio.agora = new Date('2027-01-02T12:00:00Z');
  const antigo = (await f.pedir('POST', '/api/lancamentos/manual', { valor: '100', data: '2026-12-20', cliente_id: c.id, ja_confirmado: true })).dados.lancamento;
  s = await ficha();
  assert.deepEqual(relogio(s), [0, 0, 0]);
  assert.equal(s.ultimo_pagamento_em, '2026-12-29T22:29:00.000Z'); // o mais recente pela data do pagamento ainda é o Pix

  // negando o que foi confirmado por último, o saldo e o cronômetro voltam para a confirmação anterior
  f.relogio.agora = new Date('2027-01-02T13:00:00Z');
  await f.pedir('POST', `/api/lancamentos/${antigo.id}/reabrir`);
  await f.pedir('POST', `/api/lancamentos/${antigo.id}/negar`, {});
  s = await ficha();
  assert.equal(s.saldo.pago_centavos, 34000);
  assert.equal(s.qtd_pagamentos, 1);
  assert.equal(s.contador.desde, '2026-12-31T00:25:00.000Z');
  assert.equal(s.contador.dias, 2);

  // reabrir e confirmar de novo o mesmo pagamento também zera
  await f.pedir('POST', `/api/lancamentos/${pix.id}/reabrir`);
  assert.equal((await ficha()).contador.sem_pagamento, true);
  await f.pedir('POST', `/api/lancamentos/${pix.id}/confirmar`, {});
  s = await ficha();
  assert.equal(s.contador.desde, '2027-01-02T13:00:00.000Z');
  assert.deepEqual(relogio(s), [0, 0, 0]);

  // ficha gravada antes desta regra (sem a data da confirmação) se corrige sozinha, na lista e na ficha
  const guardada = await f.gaveta.ler('clientes', c.id);
  delete guardada.ultima_confirmacao_em;
  guardada.ultimo_pagamento_so_data = false;
  await f.gaveta.gravar('clientes', guardada);
  const naLista = (await f.pedir('GET', '/api/clientes')).dados.find((x) => x.id === c.id);
  assert.equal(naLista.contador.desde, '2027-01-02T13:00:00.000Z');
  await f.gaveta.gravar('clientes', guardada);
  assert.equal((await ficha()).contador.desde, '2027-01-02T13:00:00.000Z');
  assert.equal('ultimo_pagamento_so_data' in (await f.gaveta.ler('clientes', c.id)), false);

  // negando o único que sobrou: volta a "sem pagamento", contando desde o cadastro
  await f.pedir('POST', `/api/lancamentos/${pix.id}/reabrir`);
  await f.pedir('POST', `/api/lancamentos/${pix.id}/negar`, {});
  s = await ficha();
  assert.equal(s.saldo.pago_centavos, 0);
  assert.equal(s.contador.sem_pagamento, true);
  assert.equal(s.contador.desde, s.criado_em);
});

test('B3: no dia do vencimento é "vence hoje"; atraso só a partir do dia seguinte', async () => {
  const f = criarFerramenta({ agora: '2026-12-30T15:00:00Z' });
  await f.instalar();
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1.000,00', dia_vencimento: 30 });
  let s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.vence_hoje, true);
  assert.equal(s.vencimento.em_atraso, false);
  assert.equal(s.vencimento.dias_de_atraso, 0);
  assert.equal(s.vencimento.proximo, '2027-01-30');
  assert.equal(s.vencimento.dias_para_proximo, 31);

  f.relogio.agora = new Date('2026-12-31T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.vence_hoje, false);
  assert.equal(s.vencimento.em_atraso, true);
  assert.equal(s.vencimento.dias_de_atraso, 1);

  assert.equal(proximoVencimento(31, '2027-01-31'), '2027-02-28'); // fevereiro usa o último dia
  assert.equal(proximoVencimento(10, '2026-12-05'), '2026-12-10');
  assert.equal(proximoVencimento(10, '2026-12-10'), '2027-01-10');
});

test('D2: cada campo dos ajustes é gravado sozinho, sem apagar os outros', async () => {
  const f = criarFerramenta();
  await f.instalar();
  // só o prazo do aviso (o campo que "voltava para 30")
  let r = await f.pedir('PUT', '/api/ajustes', { alerta_dias: 3 });
  assert.equal(r.status, 200);
  let a = (await f.pedir('GET', '/api/ajustes')).dados;
  assert.equal(a.alerta_dias, 3);
  assert.equal(a.favorecidos.length, 1);          // a conta cadastrada continua lá
  assert.equal(a.nome_escritorio, 'Escritório Exemplo');

  // só um número do WhatsApp
  await f.pedir('PUT', '/api/ajustes', { whatsapp: { numero_dona: '11 91234-5678' } });
  // só um campo do recibo; CPF de quem assina fica mascarado, CNPJ fica inteiro
  await f.pedir('PUT', '/api/ajustes', { recibo: { cidade: 'Cidade Exemplo' } });
  await f.pedir('PUT', '/api/ajustes', { recibo: { emitente_documento: '111.222.333-44' } });
  a = (await f.pedir('GET', '/api/ajustes')).dados;
  assert.equal(a.alerta_dias, 3);
  assert.equal(a.whatsapp.numero_dona, '11912345678');
  assert.equal(a.recibo.cidade, 'Cidade Exemplo');
  assert.equal(a.recibo.emitente_documento, '***.222.333-**');
  assert.equal(a.recibo.referente_padrao, 'honorários advocatícios');
  assert.equal(a.recibo.mostrar_saldo, true);
  assert.equal((await f.pedir('PUT', '/api/ajustes', { recibo: { emitente_documento: '123' } })).dados.erro.codigo, 'D2-01');
  await f.pedir('PUT', '/api/ajustes', { recibo: { emitente_documento: '' } });
  assert.equal((await f.pedir('GET', '/api/ajustes')).dados.recibo.emitente_documento, '');

  // o prazo geral novo vale para o cliente sem prazo próprio
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1.000,00' });
  f.avancar(3 * 24 * 3600 * 1000 + 60000);
  const s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.limite_dias, 3);
  assert.equal(s.alerta, true);
});
