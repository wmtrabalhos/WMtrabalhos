// TESTES DA BASE — dinheiro, datas, texto e as duas gavetas (memória e D1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerValor, formatarReais } from '../src/base/dinheiro.js';
import { dataValida, instanteDe, dataLocalDe, horaLocalDe, decorrido, ultimoVencimento, somarDias, diasEntre } from '../src/base/datas.js';
import { normalizarNome, documentosBatem, mascararDocumento, mesmoTelefone } from '../src/base/texto.js';
import { criarGavetaMemoria } from '../src/base/gaveta-memoria.js';
import { criarGavetaD1 } from '../src/base/gaveta-d1.js';
import { Falha } from '../src/erros.js';
import { d1DeTeste } from './d1-de-teste.js';

test('dinheiro: lê os formatos brasileiros e devolve centavos', () => {
  assert.equal(lerValor('R$ 1.234,56'), 123456);
  assert.equal(lerValor('800,00'), 80000);
  assert.equal(lerValor('350'), 35000);
  assert.equal(lerValor('1.500'), 150000);
  assert.equal(lerValor('1234.56'), 123456);
  assert.equal(lerValor('0,50'), 50);
  assert.equal(lerValor(12.5), 1250);
  assert.equal(lerValor('abc'), null);
  assert.equal(lerValor(''), null);
  assert.equal(lerValor(null), null);
  assert.equal(formatarReais(123456), 'R$ 1.234,56');
  assert.equal(formatarReais(-50), '-R$ 0,50');
});

test('datas: horário de Brasília, contador e vencimento', () => {
  assert.equal(dataValida('2026-02-30'), false);
  assert.equal(dataValida('2026-12-28'), true);
  assert.equal(instanteDe('2026-12-28', '14:30:10'), '2026-12-28T17:30:10.000Z');
  assert.equal(instanteDe('2026-12-28', null), '2026-12-28T15:00:00.000Z');
  assert.equal(dataLocalDe('2026-12-29T01:30:00Z'), '2026-12-28'); // 22h30 do dia 28 em Brasília
  assert.equal(horaLocalDe('2026-12-29T01:30:00Z'), '22:30:00');
  assert.deepEqual(decorrido('2026-12-28T17:30:00Z', '2026-12-30T19:45:00Z'), { dias: 2, horas: 2, minutos: 15, total_minutos: 2 * 1440 + 135 });
  assert.equal(ultimoVencimento(10, '2026-12-30'), '2026-12-10');
  assert.equal(ultimoVencimento(31, '2026-12-30'), '2026-11-30'); // novembro tem 30 dias
  assert.equal(ultimoVencimento(10, '2027-01-05'), '2026-12-10'); // vira o ano
  assert.equal(somarDias('2026-12-10', -10), '2026-11-30');
  assert.equal(diasEntre('2026-12-10', '2026-12-30'), 20);
});

test('texto: nomes, documentos mascarados e telefones', () => {
  assert.equal(normalizarNome('  José  d\'Ávila Jr. '), 'JOSE D AVILA JR');
  assert.equal(documentosBatem('***.111.222-**', '333.111.222-44'), true);
  assert.equal(documentosBatem('***.111.222-**', '***.111.223-**'), false);
  assert.equal(documentosBatem('12.345.678/0001-90', '12345678000190'), true);
  assert.equal(documentosBatem('12.345.678/0001-90', '***.111.222-**'), false); // CNPJ x CPF
  assert.equal(documentosBatem('***.***.**2-**', '***.111.222-**'), false);     // pouco para comparar
  assert.equal(mascararDocumento('333.111.222-44'), '***.111.222-**');           // CPF completo nunca é guardado
  assert.equal(mascararDocumento('12345678000190'), '12.345.678/0001-90');
  assert.equal(mascararDocumento('qualquer coisa'), null);
  assert.equal(mesmoTelefone('5511987654321', '551187654321'), true);            // com e sem o nono dígito
  assert.equal(mesmoTelefone('(11) 98765-4321', '5511987654321'), true);
  assert.equal(mesmoTelefone('5511987654321', '5511987654322'), false);
});

// O mesmo roteiro roda nas duas gavetas: se as duas passam, trocar de banco não muda o comportamento.
for (const [nome, criar] of [['memória', () => criarGavetaMemoria()], ['D1 (SQLite)', () => criarGavetaD1(d1DeTeste())]]) {
  test(`gaveta ${nome}: gravar, ler, listar, único, criar e arquivos`, async () => {
    const g = criar();
    await g.gravar('lancamentos', { id: 'a', criado_em: '2026-12-01T10:00:00.000Z', estado: 'amarelo', mes: '2026-12', cliente_id: 'c1', id_transacao: 'E1', valor: 1 });
    await g.gravar('lancamentos', { id: 'b', criado_em: '2026-12-02T10:00:00.000Z', estado: 'verde', mes: '2026-12', cliente_id: 'c1', id_transacao: null });
    await g.gravar('lancamentos', { id: 'c', criado_em: '2026-12-03T10:00:00.000Z', estado: 'verde', mes: '2026-11', cliente_id: null, id_transacao: null });

    assert.equal((await g.ler('lancamentos', 'a')).valor, 1);
    assert.equal(await g.ler('lancamentos', 'nao-existe'), null);
    assert.deepEqual((await g.listar('lancamentos')).map((l) => l.id), ['c', 'b', 'a']);            // mais novo primeiro
    assert.deepEqual((await g.listar('lancamentos', { estado: 'verde', mes: '2026-12' })).map((l) => l.id), ['b']);
    assert.deepEqual((await g.listar('lancamentos', { cliente_id: 'c1' }, { limite: 1 })).map((l) => l.id), ['b']);
    assert.deepEqual((await g.listar('lancamentos', { id_transacao: 'E1' })).map((l) => l.id), ['a']);

    // código de transação repetido é barrado; vários "sem código" são permitidos
    await assert.rejects(g.gravar('lancamentos', { id: 'd', criado_em: '2026-12-04T10:00:00.000Z', estado: 'amarelo', id_transacao: 'E1' }),
      (e) => e instanceof Falha && e.codigo === 'Z1-02');
    // atualizar o próprio registro não esbarra no único
    await g.gravar('lancamentos', { id: 'a', criado_em: '2026-12-01T10:00:00.000Z', estado: 'verde', mes: '2026-12', cliente_id: 'c1', id_transacao: 'E1', valor: 2 });
    assert.equal((await g.ler('lancamentos', 'a')).estado, 'verde');
    assert.deepEqual((await g.listar('lancamentos', { estado: 'amarelo' })).length, 0);

    assert.equal(await g.criar('entradas', { id: 'm1', criado_em: '2026-12-01T10:00:00.000Z' }), true);
    assert.equal(await g.criar('entradas', { id: 'm1', criado_em: '2026-12-01T10:00:00.000Z' }), false); // segunda vez não cria

    await g.apagar('lancamentos', 'c');
    assert.equal(await g.ler('lancamentos', 'c'), null);
    await assert.rejects(g.listar('lancamentos', { campo_que_nao_existe: 1 }));

    // arquivo maior que um pedaço (900 KB) volta idêntico
    const grande = new Uint8Array(2 * 1024 * 1024 + 123);
    for (let i = 0; i < grande.length; i++) grande[i] = (i * 31) % 251;
    await g.gravarBlob('arq1', grande);
    const lido = await g.lerBlob('arq1');
    assert.equal(lido.length, grande.length);
    assert.equal(Buffer.compare(Buffer.from(lido), Buffer.from(grande)), 0);
    await g.apagarBlob('arq1');
    assert.equal(await g.lerBlob('arq1'), null);
  });
}
