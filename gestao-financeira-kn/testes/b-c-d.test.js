// TESTES DOS PROCESSOS B (clientes), C (caixa) e D (acesso e ajustes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarFerramenta, pixDeTeste, SENHA, CHAVE, DIA } from './apoio.js';

async function pagar(f, cliente, { valor, data, hora, n }) {
  const r = await f.pedir('POST', '/api/lancamentos/manual', { valor, data, hora, cliente_id: cliente.id, ja_confirmado: true, tipo: 'pix' });
  assert.equal(r.status, 200, 'pagamento ' + n);
  return r.dados.lancamento;
}

test('B1: ficha — campos obrigatórios, nome repetido, arquivar', async () => {
  const f = criarFerramenta();
  await f.instalar();
  assert.equal((await f.pedir('POST', '/api/clientes', { nome: '  ' })).dados.erro.codigo, 'B1-01');
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '3.000,00', parcela: '500', dia_vencimento: 10, documento: '333.111.222-44', telefone: '(11) 98765-4321' });
  assert.equal(c.valor_combinado_centavos, 300000);
  assert.equal(c.parcela_centavos, 50000);
  assert.equal(c.documento, '***.111.222-**');
  assert.equal(c.telefone, '11987654321');
  assert.equal((await f.pedir('POST', '/api/clientes', { nome: 'maria teste da silva' })).dados.erro.codigo, 'B1-03');
  assert.equal((await f.pedir('POST', '/api/clientes', { nome: 'Outro', dia_vencimento: 40 })).dados.erro.codigo, 'B1-04');
  assert.equal((await f.pedir('GET', '/api/clientes/nao-existe')).dados.erro.codigo, 'B1-02');
  await f.pedir('PATCH', '/api/clientes/' + c.id, { arquivado: true });
  assert.equal((await f.pedir('GET', '/api/clientes')).dados.length, 0);
  assert.equal((await f.pedir('GET', '/api/clientes?arquivados=1')).dados.length, 1);
  // com o primeiro arquivado, o nome fica livre
  assert.equal((await f.pedir('POST', '/api/clientes', { nome: 'Maria Teste da Silva' })).status, 200);
});

test('B2 e B3: saldo, contador de dias/horas/minutos, alerta e quitação', async () => {
  const f = criarFerramenta({ agora: '2026-12-01T15:00:00Z' });
  await f.instalar();
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1.000,00' });

  // sem pagamento: o contador corre desde o cadastro
  f.avancar(3 * DIA + 2 * 3600 * 1000 + 5 * 60 * 1000);
  let s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.contador.sem_pagamento, true);
  assert.deepEqual([s.contador.dias, s.contador.horas, s.contador.minutos], [3, 2, 5]);
  assert.equal(s.alerta, false);

  // pagou 400 no dia 03/12; o pagamento foi confirmado em 05/12 às 11h30: o cronômetro parte da confirmação
  f.relogio.agora = new Date('2026-12-05T14:30:00Z');
  await pagar(f, c, { valor: '400', data: '2026-12-03', hora: '09:00' });
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.contador.total_minutos, 0);
  f.relogio.agora = new Date('2026-12-06T18:00:00Z'); // 1 dia, 3 h e 30 min depois da confirmação
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.contador.sem_pagamento, false);
  assert.equal(s.contador.desde, '2026-12-05T14:30:00.000Z');
  assert.deepEqual([s.contador.dias, s.contador.horas, s.contador.minutos], [1, 3, 30]);
  assert.equal(s.saldo.em_aberto_centavos, 60000);
  assert.equal(s.alerta, false);

  // 30 dias sem pagar e ainda devendo: alerta
  await f.irPara('2027-01-04T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.contador.dias, 30);
  assert.equal(s.alerta, true);
  let painel = (await f.pedir('GET', '/api/painel')).dados;
  assert.equal(painel.clientes.em_alerta.length, 1);
  assert.equal(painel.clientes.em_aberto_centavos, 60000);

  // limite próprio do cliente vale mais que o geral
  await f.pedir('PATCH', '/api/clientes/' + c.id, { alerta_dias: 45 });
  assert.equal((await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente.alerta, false);
  await f.pedir('PATCH', '/api/clientes/' + c.id, { alerta_dias: '' });
  // limite geral alterado nos Ajustes
  await f.pedir('PUT', '/api/ajustes', { alerta_dias: 60 });
  assert.equal((await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente.alerta, false);
  await f.pedir('PUT', '/api/ajustes', { alerta_dias: 30 });

  // novo pagamento zera o contador e apaga o alerta
  await pagar(f, c, { valor: '100', data: '2027-01-04' });
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.contador.total_minutos, 0);
  assert.equal(s.alerta, false);

  // quitou: mesmo muito tempo depois, não há alerta
  await pagar(f, c, { valor: '500', data: '2027-01-04' });
  await f.irPara('2027-04-04T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.saldo.quitado, true);
  assert.equal(s.saldo.em_aberto_centavos, 0);
  assert.equal(s.alerta, false);
  painel = (await f.pedir('GET', '/api/painel')).dados;
  assert.equal(painel.clientes.devendo, 0);
});

test('B3: vencimento opcional — em atraso quando o vencimento passou sem pagamento', async () => {
  const f = criarFerramenta({ agora: '2026-11-01T15:00:00Z' });
  await f.instalar();
  const c = await f.criarCliente({ nome: 'João Exemplo Souza', valor_combinado: '2.000,00', parcela: '500', dia_vencimento: 10 });

  f.relogio.agora = new Date('2026-11-08T15:00:00Z');
  let s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.em_atraso, false); // cadastrado depois do último vencimento (10/10)

  f.relogio.agora = new Date('2026-11-15T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.ultimo, '2026-11-10');
  assert.equal(s.vencimento.em_atraso, true);
  assert.equal(s.vencimento.dias_de_atraso, 5);

  await pagar(f, c, { valor: '500', data: '2026-11-15' });
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.em_atraso, false);

  // pagamento adiantado (5 dias antes do vencimento de dezembro) vale para dezembro
  await pagar(f, c, { valor: '500', data: '2026-12-05' });
  await f.irPara('2026-12-20T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.em_atraso, false);

  // janeiro sem pagamento
  await f.irPara('2027-01-12T15:00:00Z');
  s = (await f.pedir('GET', '/api/clientes/' + c.id)).dados.cliente;
  assert.equal(s.vencimento.em_atraso, true);
  assert.equal(s.vencimento.dias_de_atraso, 2);
});

test('C1 e C2: saídas lançadas à mão e balanço do mês (só o confirmado conta)', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const c = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '5000' });
  await pagar(f, c, { valor: '1.200,00', data: '2026-12-10' });
  await pagar(f, c, { valor: '300,00', data: '2026-11-28' });   // mês anterior
  await f.enviarArquivo(pixDeTeste());                           // amarelo: não conta

  assert.equal((await f.pedir('POST', '/api/saidas', { descricao: 'Aluguel', valor: '', data: '2026-12-05' })).dados.erro.codigo, 'C1-01');
  const aluguel = (await f.pedir('POST', '/api/saidas', { descricao: 'Aluguel da sala', categoria: 'Aluguel', valor: '700,00', data: '2026-12-05' })).dados;
  await f.pedir('POST', '/api/saidas', { descricao: 'Internet', categoria: 'Contas (luz, água, internet)', valor: '120,50', data: '2026-12-08' });
  await f.pedir('POST', '/api/saidas', { descricao: 'Custas', categoria: 'Custas processuais', valor: '80', data: '2026-11-20' });

  let b = (await f.pedir('GET', '/api/balanco?mes=2026-12')).dados;
  assert.equal(b.entradas_centavos, 120000);
  assert.equal(b.saidas_centavos, 82050);
  assert.equal(b.balanco_centavos, 37950);
  assert.equal(b.qtd_entradas, 1);
  assert.deepEqual(b.saidas_por_categoria[0], { categoria: 'Aluguel', centavos: 70000 });

  b = (await f.pedir('GET', '/api/balanco?mes=2026-11')).dados;
  assert.equal(b.balanco_centavos, 30000 - 8000);
  assert.equal((await f.pedir('GET', '/api/balanco?mes=dezembro')).dados.erro.codigo, 'C2-01');

  // alterar e apagar saída: fica no histórico com o valor anterior
  await f.pedir('PATCH', '/api/saidas/' + aluguel.id, { valor: '750,00' });
  assert.equal((await f.pedir('GET', '/api/balanco?mes=2026-12')).dados.saidas_centavos, 87050);
  await f.pedir('DELETE', '/api/saidas/' + aluguel.id);
  assert.equal((await f.pedir('GET', '/api/balanco?mes=2026-12')).dados.saidas_centavos, 12050);
  assert.equal((await f.pedir('DELETE', '/api/saidas/' + aluguel.id)).dados.erro.codigo, 'C1-02');
  const hist = await f.gaveta.listar('historico', { alvo_id: aluguel.id });
  assert.deepEqual(hist.map((h) => h.acao).reverse(), ['criou_saida', 'alterou_saida', 'apagou_saida']);
  assert.equal(hist.find((h) => h.acao === 'alterou_saida').detalhes.antes.valor_centavos, 70000);
  assert.equal((await f.pedir('GET', '/api/saidas?mes=2026-12')).dados.saidas.length, 1);
});

test('D1: instalação protegida, senha, sessão, travamento e bloqueio de aparelhos', async () => {
  const f = criarFerramenta();
  assert.deepEqual((await f.pedir('GET', '/api/estado')).dados.instalado, false);
  assert.equal((await f.pedir('GET', '/api/painel')).dados.erro.codigo, 'D1-07');
  assert.equal((await f.pedir('POST', '/api/entrar', { senha: SENHA })).dados.erro.codigo, 'D1-09');
  assert.equal((await f.pedir('POST', '/api/instalar', { chave: 'errada', senha: SENHA })).dados.erro.codigo, 'D1-02');
  assert.equal((await f.pedir('POST', '/api/instalar', { chave: CHAVE, senha: 'curta' })).dados.erro.codigo, 'D1-03');
  const inst = await f.pedir('POST', '/api/instalar', { chave: CHAVE, nome: 'Dona Teste', senha: SENHA });
  assert.equal(inst.status, 200);
  assert.match(inst.cookie, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await f.pedir('POST', '/api/instalar', { chave: CHAVE, senha: SENHA })).dados.erro.codigo, 'D1-04');
  assert.equal((await f.pedir('GET', '/api/estado')).dados.logado, true);
  assert.equal((await f.pedir('GET', '/api/painel')).status, 200);

  // a senha não é guardada em lugar nenhum
  const guardado = JSON.stringify(await f.gaveta.listar('ajustes')) + JSON.stringify(await f.gaveta.listar('sessoes'));
  assert.ok(!guardado.includes(SENHA));
  const cookieCelular = f.estado.cookie;
  assert.ok(!guardado.includes(cookieCelular.split('=')[1])); // nem o token da sessão (só o resumo dele)

  // alteração sem o cabeçalho do painel é recusada
  assert.equal((await f.pedir('POST', '/api/clientes', { nome: 'X' }, { semCabecalho: true })).dados.erro.codigo, 'D1-08');

  // segundo aparelho entra; o primeiro bloqueia os outros
  const outro = await f.pedir('POST', '/api/entrar', { senha: SENHA }, { cookie: null });
  const cookieNotebook = outro.cookie.split(';')[0];
  assert.equal((await f.pedir('GET', '/api/painel', undefined, { cookie: cookieNotebook })).status, 200);
  assert.equal((await f.pedir('GET', '/api/aparelhos')).dados.length, 2);
  assert.equal((await f.pedir('POST', '/api/aparelhos/bloquear-outros')).dados.encerradas, 1);
  assert.equal((await f.pedir('GET', '/api/painel', undefined, { cookie: cookieNotebook })).dados.erro.codigo, 'D1-07');
  assert.equal((await f.pedir('GET', '/api/painel')).status, 200);

  // sair encerra a sessão
  await f.pedir('POST', '/api/sair');
  assert.equal((await f.pedir('GET', '/api/painel', undefined, { cookie: cookieCelular })).dados.erro.codigo, 'D1-07');

  // cinco senhas erradas travam por 15 minutos, mesmo com a senha certa
  for (let i = 0; i < 5; i++) assert.equal((await f.pedir('POST', '/api/entrar', { senha: 'errada-errada' })).dados.erro.codigo, 'D1-05');
  assert.equal((await f.pedir('POST', '/api/entrar', { senha: SENHA })).dados.erro.codigo, 'D1-06');
  f.avancar(16 * 60 * 1000);
  assert.equal((await f.pedir('POST', '/api/entrar', { senha: SENHA })).status, 200);

  // sessão vence em 30 dias
  f.avancar(31 * DIA);
  assert.equal((await f.pedir('GET', '/api/painel')).dados.erro.codigo, 'D1-07');

  // trocar a senha
  await f.pedir('POST', '/api/entrar', { senha: SENHA });
  assert.equal((await f.pedir('POST', '/api/senha', { senha_atual: 'errada', senha_nova: 'nova-senha-456789' })).dados.erro.codigo, 'D1-05');
  assert.equal((await f.pedir('POST', '/api/senha', { senha_atual: SENHA, senha_nova: 'nova-senha-456789' })).status, 200);
  await f.pedir('POST', '/api/sair');
  assert.equal((await f.pedir('POST', '/api/entrar', { senha: SENHA })).dados.erro.codigo, 'D1-05');
  assert.equal((await f.pedir('POST', '/api/entrar', { senha: 'nova-senha-456789' })).status, 200);
});

test('D1: sem CHAVE_INSTALACAO na hospedagem, ninguém instala', async () => {
  const f = criarFerramenta({ config: { CHAVE_INSTALACAO: '' } });
  assert.equal((await f.pedir('POST', '/api/instalar', { chave: '', senha: SENHA })).dados.erro.codigo, 'D1-01');
});

test('D2: ajustes — contas favorecidas, alerta e WhatsApp; CPF da conta fica mascarado', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const r = await f.pedir('PUT', '/api/ajustes', {
    nome_escritorio: 'Escritório Exemplo',
    favorecidos: [{ apelido: 'Conta PJ', nome: 'Escritório Exemplo Advocacia', documento: '12345678000190' }, { apelido: 'Conta pessoal', nome: 'Dona Teste', documento: '333.111.222-44' }],
    alerta_dias: 45,
    whatsapp: { remetentes: ['+55 (11) 98765-4321', 'x'], numero_dona: '5511912345678' },
  });
  assert.equal(r.status, 200);
  assert.equal(r.dados.favorecidos[1].documento, '***.111.222-**');
  assert.deepEqual(r.dados.whatsapp.remetentes, ['5511987654321']);
  assert.equal(r.dados.alerta_dias, 45);
  assert.equal((await f.pedir('PUT', '/api/ajustes', { alerta_dias: 0 })).dados.erro.codigo, 'D2-01');
  assert.equal((await f.pedir('PUT', '/api/ajustes', { favorecidos: [{ apelido: 'x', documento: '123' }] })).dados.erro.codigo, 'D2-01');
  // pagamento para a conta pessoal (CPF mascarado no comprovante) é reconhecido
  const l = (await f.enviarArquivo(pixDeTeste({ recebedor_nome: 'Dona Teste', recebedor_documento: '***.111.222-**' }))).dados.lancamento;
  assert.deepEqual(l.avisos, []);
});

test('Z0: endereço inexistente e pedido sem JSON', async () => {
  const f = criarFerramenta();
  await f.instalar();
  assert.equal((await f.pedir('GET', '/api/nada')).dados.erro.codigo, 'Z0-03');
  assert.equal((await f.pedir('POST', '/api/clientes', 'isto não é json')).dados.erro.codigo, 'Z0-02');
});
