// TESTES DO PROCESSO A — RECEBIMENTO (etapas A1 a A7), do envio do comprovante até a decisão.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarFerramenta, pixDeTeste, arquivoDeTeste, DIA } from './apoio.js';
import { tipoPeloConteudo } from '../src/processos/a-recebimento/a2-arquivo.js';
import { arrumarLeitura } from '../src/processos/a-recebimento/a3-leitura.js';
import { analisarCodigoPix, conferir } from '../src/processos/a-recebimento/a4-conferencia.js';
import { Falha } from '../src/erros.js';

const codigos = (l) => l.avisos.map((a) => a.codigo);

test('A2: reconhece o tipo pelo conteúdo e recusa o que não é imagem nem PDF', async () => {
  assert.equal(tipoPeloConteudo(arquivoDeTeste(null, 'jpeg')), 'image/jpeg');
  assert.equal(tipoPeloConteudo(arquivoDeTeste(null, 'png')), 'image/png');
  assert.equal(tipoPeloConteudo(arquivoDeTeste(null, 'pdf')), 'application/pdf');
  assert.equal(tipoPeloConteudo(new TextEncoder().encode('<html>')), null);

  const f = criarFerramenta();
  await f.instalar();
  const form = new FormData();
  form.append('arquivo', new File([new TextEncoder().encode('isto não é imagem')], 'virus.jpg'));
  const r = await f.pedir('POST', '/api/lancamentos/arquivo', form);
  assert.equal(r.status, 415);
  assert.equal(r.dados.erro.codigo, 'A2-02');
  assert.equal(r.dados.erro.etapa, 'A2');

  const vazio = new FormData();
  vazio.append('arquivo', new File([], 'vazio.jpg'));
  assert.equal((await f.pedir('POST', '/api/lancamentos/arquivo', vazio)).dados.erro.codigo, 'A2-04');
  assert.equal((await f.pedir('POST', '/api/lancamentos/arquivo', new FormData())).dados.erro.codigo, 'A1-01');
});

test('A3: arruma a leitura (centavos, data, CPF mascarado) e recusa resposta fora do formato', () => {
  const l = arrumarLeitura({ ...pixDeTeste(), eh_comprovante: true, pagador_documento: '333.111.222-44', hora_pagamento: '14:30' });
  assert.equal(l.valor_centavos, 80000);
  assert.equal(l.data_local, '2026-12-28');
  assert.equal(l.hora_local, '14:30:00');
  assert.equal(l.pago_em, '2026-12-28T17:30:00.000Z');
  assert.equal(l.mes, '2026-12');
  assert.equal(l.pagador.documento, '***.111.222-**'); // CPF completo não é guardado
  assert.equal(l.recebedor.documento, '12.345.678/0001-90');
  const ruim = arrumarLeitura({ eh_comprovante: true, tipo: 'inventado', situacao: 'x', valor: 'ilegível', data_pagamento: '31/02/2026', confianca: 'x' });
  assert.equal(ruim.tipo, 'outro');
  assert.equal(ruim.valor_centavos, null);
  assert.equal(ruim.data_local, null);
  assert.equal(ruim.confianca, 'baixa');
  assert.throws(() => arrumarLeitura({ tipo: 'pix' }), (e) => e instanceof Falha && e.codigo === 'A3-03');
});

test('A4: código Pix, favorecido, agendamento e data futura', () => {
  const c = analisarCodigoPix('E00000000202612281730ABCDE012345');
  assert.equal(c.valido, true);
  assert.equal(c.ispb, '00000000');
  assert.equal(c.banco, 'Banco do Brasil');
  assert.equal(c.instante, '2026-12-28T17:30:00.000Z');
  assert.equal(analisarCodigoPix('E0000000020261328173012345678901').valido, false); // mês 13
  assert.equal(analisarCodigoPix('E123').valido, false);

  const ajustes = { favorecidos: [{ apelido: 'Conta', nome: 'Escritório Exemplo Advocacia', documento: '12.345.678/0001-90' }] };
  const agora = new Date('2026-12-30T15:00:00Z');
  const ok = conferir(arrumarLeitura({ ...pixDeTeste(), eh_comprovante: true }), ajustes, agora);
  assert.deepEqual(ok.avisos, []);
  assert.equal(ok.banco_pelo_codigo, 'Banco do Brasil');

  const cod = (extra) => conferir(arrumarLeitura({ ...pixDeTeste(extra), eh_comprovante: true }), ajustes, agora).avisos.map((a) => a.codigo);
  assert.deepEqual(cod({ recebedor_documento: '98.765.432/0001-10' }), ['favorecido_diferente']);
  assert.deepEqual(cod({ situacao: 'agendado' }), ['agendado']);
  assert.deepEqual(cod({ hora_pagamento: '09:00:00' }), ['codigo_pix_horario']);
  assert.deepEqual(cod({ id_transacao: 'E123' }), ['codigo_pix_formato']);
  assert.deepEqual(cod({ valor: null }), ['sem_valor']);
  assert.deepEqual(cod({ data_pagamento: '2027-01-15', id_transacao: null }), ['data_futura']);
  assert.deepEqual(cod({ confianca: 'baixa', duvida: 'valor borrado' }), ['leitura_incerta']);
  assert.deepEqual(cod({ recebedor_documento: null, recebedor_nome: 'Outra Pessoa' }), ['favorecido_sem_conferir']);
  // sem contas cadastradas, só informa
  assert.deepEqual(conferir(arrumarLeitura({ ...pixDeTeste(), eh_comprovante: true }), { favorecidos: [] }, agora).avisos.map((a) => a.codigo), ['sem_contas']);
});

test('caminho completo: comprovante entra amarelo, confirma e fica verde; negar fica vermelho; sair não muda', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const cliente = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '2.400,00' });

  // entra em AMARELO, já ligado ao cliente pelo nome do pagador, sem avisos
  const envio = await f.enviarArquivo(pixDeTeste());
  assert.equal(envio.status, 200);
  const l = envio.dados.lancamento;
  assert.equal(l.estado, 'amarelo');
  assert.equal(l.valor_centavos, 80000);
  assert.equal(l.cliente_id, cliente.id);
  assert.equal(l.vinculo, 'nome');
  assert.equal(l.cliente_nome, 'Maria Teste da Silva');
  assert.deepEqual(codigos(l), []);

  // amarelo não entra no balanço nem abate o saldo
  let painel = (await f.pedir('GET', '/api/painel?mes=2026-12')).dados;
  assert.equal(painel.balanco.entradas_centavos, 0);
  assert.equal(painel.a_confirmar.qtd, 1);
  assert.equal(painel.a_confirmar.centavos, 80000);
  let ficha = (await f.pedir('GET', '/api/clientes/' + cliente.id)).dados.cliente;
  assert.equal(ficha.saldo.pago_centavos, 0);
  assert.equal(ficha.saldo.a_confirmar_centavos, 80000);
  assert.equal(ficha.saldo.em_aberto_centavos, 240000);

  // abrir e sair sem escolher: continua amarelo
  const visto = (await f.pedir('GET', '/api/lancamentos/' + l.id)).dados;
  assert.equal(visto.lancamento.estado, 'amarelo');
  assert.equal((await f.pedir('GET', '/api/lancamentos/' + l.id)).dados.lancamento.estado, 'amarelo');

  // CONFIRMAR -> verde
  const conf = await f.pedir('POST', `/api/lancamentos/${l.id}/confirmar`, {});
  assert.equal(conf.status, 200);
  assert.equal(conf.dados.estado, 'verde');
  assert.equal(conf.dados.decisao.por, 'Dona Teste');
  painel = (await f.pedir('GET', '/api/painel?mes=2026-12')).dados;
  assert.equal(painel.balanco.entradas_centavos, 80000);
  assert.equal(painel.a_confirmar.qtd, 0);
  ficha = (await f.pedir('GET', '/api/clientes/' + cliente.id)).dados.cliente;
  assert.equal(ficha.saldo.pago_centavos, 80000);
  assert.equal(ficha.saldo.em_aberto_centavos, 160000);
  assert.equal(ficha.ultimo_pagamento_em, '2026-12-28T17:30:10.000Z');

  // decidir de novo sem reabrir é recusado
  const denovo = await f.pedir('POST', `/api/lancamentos/${l.id}/negar`, {});
  assert.equal(denovo.status, 409);
  assert.equal(denovo.dados.erro.codigo, 'A7-05');

  // REABRIR -> amarelo; NEGAR -> vermelho, continua na lista e não conta
  assert.equal((await f.pedir('POST', `/api/lancamentos/${l.id}/reabrir`)).dados.estado, 'amarelo');
  const neg = await f.pedir('POST', `/api/lancamentos/${l.id}/negar`, { motivo: 'não entrou na conta' });
  assert.equal(neg.dados.estado, 'vermelho');
  assert.equal(neg.dados.decisao.motivo, 'não entrou na conta');
  const vermelhos = (await f.pedir('GET', '/api/lancamentos?estado=vermelho')).dados;
  assert.equal(vermelhos.length, 1);
  ficha = (await f.pedir('GET', '/api/clientes/' + cliente.id)).dados.cliente;
  assert.equal(ficha.saldo.pago_centavos, 0);
  assert.equal(ficha.saldo.a_confirmar_centavos, 0);
  assert.equal((await f.pedir('GET', '/api/painel?mes=2026-12')).dados.balanco.entradas_centavos, 0);

  // histórico guarda quem fez o quê
  const hist = (await f.pedir('GET', '/api/lancamentos/' + l.id)).dados.historico.map((h) => h.acao);
  assert.deepEqual(hist.slice().reverse(), ['entrou_a_confirmar', 'confirmou', 'reabriu', 'negou']);
  // o arquivo do comprovante pode ser aberto
  const arq = await f.pedir('GET', '/api/arquivos/' + l.arquivo_ids[0]);
  assert.equal(arq.status, 200);
  assert.equal(arq.resposta.headers.get('Content-Type'), 'image/jpeg');
});

test('A6: o mesmo comprovante enviado duas vezes não vira dois lançamentos', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const a = await f.enviarArquivo(pixDeTeste());
  // mesmo arquivo de novo
  const b = await f.enviarArquivo(pixDeTeste());
  assert.equal(b.dados.duplicado, true);
  assert.equal(b.dados.lancamento.id, a.dados.lancamento.id);
  // outra foto do mesmo pagamento (arquivo diferente, mesmo código de transação)
  const c = await f.enviarArquivo(pixDeTeste({ observacao: 'outra foto' }));
  assert.equal(c.dados.duplicado, true);
  assert.equal(c.dados.lancamento.id, a.dados.lancamento.id);
  assert.equal(c.dados.lancamento.arquivo_ids.length, 2);
  assert.equal((await f.pedir('GET', '/api/lancamentos')).dados.length, 1);

  // sem código de transação: mesmo valor, data e pagador só gera aviso
  await f.enviarArquivo(pixDeTeste({ id_transacao: null, tipo: 'deposito', valor: '150,00' }));
  const d = await f.enviarArquivo(pixDeTeste({ id_transacao: null, tipo: 'deposito', valor: '150,00', observacao: 'segunda via' }));
  assert.equal(d.dados.duplicado, false);
  assert.ok(codigos(d.dados.lancamento).includes('possivel_duplicado'));
});

test('A5: vínculo por pagador conhecido, por legenda, e nenhum quando há dúvida', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const maria = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1000' });
  const joao = await f.criarCliente({ nome: 'João Exemplo Souza', valor_combinado: '1000' });

  // pagador desconhecido: fica sem cliente; ao confirmar escolhendo o cliente, a ferramenta lembra
  const pagador = { pagador_nome: 'Pedro Parente Fictício', pagador_documento: '***.555.666-**' };
  const a = await f.enviarArquivo(pixDeTeste({ ...pagador, id_transacao: 'E00000000202612281730AAAAAAAAAA1' }));
  assert.equal(a.dados.lancamento.cliente_id, null);
  const semCliente = await f.pedir('POST', `/api/lancamentos/${a.dados.lancamento.id}/confirmar`, {});
  assert.equal(semCliente.dados.erro.codigo, 'A7-02');
  await f.pedir('POST', `/api/lancamentos/${a.dados.lancamento.id}/confirmar`, { cliente_id: joao.id });
  const b = await f.enviarArquivo(pixDeTeste({ ...pagador, id_transacao: 'E00000000202612281730AAAAAAAAAA2', valor: '100,00' }));
  assert.equal(b.dados.lancamento.cliente_id, joao.id);
  assert.equal(b.dados.lancamento.vinculo, 'documento');

  // nome do cliente escrito na legenda
  const c = await f.enviarArquivo(pixDeTeste({ pagador_nome: 'Empresa Qualquer Ltda', pagador_documento: null, id_transacao: 'E00000000202612281730AAAAAAAAAA3' }), { legenda: 'pagamento da maria teste da silva' });
  assert.equal(c.dados.lancamento.cliente_id, maria.id);
  assert.equal(c.dados.lancamento.vinculo, 'legenda');

  // o mesmo pagador ligado a dois clientes: não escolhe nenhum
  await f.pedir('PATCH', '/api/clientes/' + maria.id, { pagadores: [{ nome: 'Pedro Parente Fictício', documento: '***.555.666-**' }] });
  const d = await f.enviarArquivo(pixDeTeste({ ...pagador, id_transacao: 'E00000000202612281730AAAAAAAAAA4', valor: '50,00' }));
  assert.equal(d.dados.lancamento.cliente_id, null);
});

test('A3 falhando: o comprovante entra em amarelo mesmo assim, com aviso e ocorrência; depois é corrigido à mão', async () => {
  const leitorQuebrado = { nome: 'quebrado', async ler() { throw new Error('serviço fora do ar'); } };
  const f = criarFerramenta({ leitor: leitorQuebrado });
  await f.instalar();
  const cliente = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1000' });
  const r = await f.enviarArquivo(pixDeTeste());
  assert.equal(r.status, 200);
  const l = r.dados.lancamento;
  assert.equal(l.estado, 'amarelo');
  assert.equal(l.valor_centavos, null);
  assert.deepEqual(codigos(l), ['leitura_falhou']);
  assert.match(l.avisos[0].texto, /A3-02/);
  const oco = (await f.pedir('GET', '/api/ocorrencias')).dados;
  assert.equal(oco[0].codigo, 'A3-02');
  assert.equal(oco[0].arquivo, 'src/processos/a-recebimento/a3-leitor-claude.js');

  // sem valor nem data não confirma
  assert.equal((await f.pedir('POST', `/api/lancamentos/${l.id}/confirmar`, { cliente_id: cliente.id })).dados.erro.codigo, 'A7-03');
  // corrige à mão e confirma
  assert.equal((await f.pedir('PATCH', '/api/lancamentos/' + l.id, { valor: 'abc' })).dados.erro.codigo, 'A7-07');
  const cor = await f.pedir('PATCH', '/api/lancamentos/' + l.id, { valor: '300,00', data: '2026-12-29', tipo: 'pix', cliente_id: cliente.id });
  assert.equal(cor.dados.valor_centavos, 30000);
  assert.equal(cor.dados.mes, '2026-12');
  assert.ok(!codigos(cor.dados).includes('leitura_falhou'));
  assert.equal((await f.pedir('POST', `/api/lancamentos/${l.id}/confirmar`, {})).dados.estado, 'verde');
  // verde não aceita correção
  assert.equal((await f.pedir('PATCH', '/api/lancamentos/' + l.id, { valor: '1' })).dados.erro.codigo, 'A7-05');

  // "ler de novo" com o leitor de volta
  const g = criarFerramenta({ leitor: leitorQuebrado });
  await g.instalar();
  const r2 = await g.enviarArquivo(pixDeTeste());
  g.estado.leitor = (await import('../src/processos/a-recebimento/a3-leitor-simulado.js')).criarLeitorSimulado();
  const relido = await g.pedir('POST', `/api/lancamentos/${r2.dados.lancamento.id}/reler`);
  assert.equal(relido.dados.relido, true);
  assert.equal(relido.dados.lancamento.valor_centavos, 80000);
  assert.equal(relido.dados.lancamento.id_transacao, 'E00000000202612281730ABCDE012345');
  assert.deepEqual(codigos(relido.dados.lancamento), []);
});

test('sem leitor configurado: entra em amarelo com o erro A3-01', async () => {
  const f = criarFerramenta({ leitor: null });
  await f.instalar();
  const r = await f.enviarArquivo(pixDeTeste());
  assert.equal(r.dados.lancamento.estado, 'amarelo');
  assert.match(r.dados.lancamento.avisos[0].texto, /A3-01/);
});

test('A1 manual: pagamento em dinheiro digitado pela dona, já confirmado ou a confirmar', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const cliente = await f.criarCliente({ nome: 'Maria Teste da Silva', valor_combinado: '1000' });
  assert.equal((await f.pedir('POST', '/api/lancamentos/manual', { valor: '', data: '2026-12-29' })).dados.erro.codigo, 'A1-02');
  const a = await f.pedir('POST', '/api/lancamentos/manual', { valor: '200', data: '2026-12-29', cliente_id: cliente.id, ja_confirmado: true, observacao: 'pagou no balcão' });
  assert.equal(a.dados.lancamento.estado, 'verde');
  assert.equal(a.dados.lancamento.tipo, 'dinheiro');
  assert.equal(a.dados.lancamento.origem, 'manual');
  const b = await f.pedir('POST', '/api/lancamentos/manual', { valor: '50', data: '2026-12-29' });
  assert.equal(b.dados.lancamento.estado, 'amarelo');
  const ficha = (await f.pedir('GET', '/api/clientes/' + cliente.id)).dados.cliente;
  assert.equal(ficha.saldo.pago_centavos, 20000);
  assert.equal(ficha.qtd_pagamentos, 1);
});

test('comprovante de agendamento entra com aviso grave', async () => {
  const f = criarFerramenta();
  await f.instalar();
  const r = await f.enviarArquivo(pixDeTeste({ situacao: 'agendado' }));
  const aviso = r.dados.lancamento.avisos.find((a) => a.codigo === 'agendado');
  assert.equal(aviso.nivel, 'grave');
  void DIA;
});
