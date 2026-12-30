// TESTE — entrada pela conversa (fase de teste): o comprovante mandado na conversa passa pelas
// mesmas etapas e vira a lista de gravações para o banco do artefato. Dados fictícios.

import test from 'node:test';
import assert from 'node:assert/strict';
import { lancarPelaConversa, ponteiroDoArquivo } from '../ferramentas/entrada-pela-conversa.js';
import { arquivoDeTeste, pixDeTeste, CNPJ_ESCRITORIO } from './apoio.js';

const agora = () => new Date('2026-12-29T15:00:00Z');
const conta = { favorecidos: [{ apelido: 'Conta', nome: 'Escritório Exemplo Advocacia', documento: CNPJ_ESCRITORIO }] };
// a leitura feita na conversa chega completa, com todos os campos do ESQUEMA
const lido = (extra) => ({ eh_comprovante: true, observacao: null, duvida: null, ...pixDeTeste(extra) });
const doTipo = (ops, colecao) => ops.filter((o) => o.path.startsWith('gfkn_' + colecao + '/'));

test('conversa: comprovante entra amarelo, com origem "conversa", e sai a lista de gravações', async () => {
  const r = await lancarPelaConversa({ bytes: arquivoDeTeste(null), nome: 'pix.jpg', leitura: lido(), ajustes: conta, agora });
  assert.equal(r.resumo.estado, 'amarelo');
  assert.equal(r.resumo.repetido, false);
  assert.deepEqual(r.resumo.avisos, []);
  const [lanc] = doTipo(r.ops, 'lancamentos');
  assert.equal(lanc.op, 'set');
  assert.equal(lanc.data.origem, 'conversa');
  assert.equal(lanc.data.valor_centavos, 80000);
  assert.equal(doTipo(r.ops, 'ajustes').length, 1);
  assert.equal(doTipo(r.ops, 'arquivos').length, 1);
  assert.ok(doTipo(r.ops, 'historico').length >= 1);
  assert.ok(r.ops.every((o) => /^gfkn_[a-z]+\/[A-Za-z0-9_:@+~.-]+$/.test(o.path)), 'caminhos aceitos pelo banco do artefato');
  assert.ok(r.ops.every((o) => !('ifVersion' in o)), 'banco vazio: nada a conferir de versão');
  const p = ponteiroDoArquivo(r.arquivo, 'idnoartefato');
  assert.match(p.path, /^gfkn_blobs\//);
  assert.deepEqual(Object.keys(p.data).sort(), ['arquivo', 'bytes', 'id', 'tipo']);
  assert.equal(p.data.tipo, 'image/jpeg');
});

test('conversa: usa o que já está guardado — sugere o cliente e não duplica o mesmo arquivo', async () => {
  const bytes = arquivoDeTeste(null);
  const primeiro = await lancarPelaConversa({ bytes, nome: 'pix.jpg', leitura: lido(), ajustes: conta, agora });
  // o que ficou guardado, no formato em que o banco do artefato devolve
  const estado = {};
  for (const o of primeiro.ops) (estado[o.path.split('/')[0].slice(5)] ||= []).push({ data: o.data, version: 1 });
  estado.clientes = [{ version: 3, data: { id: 'cli_1', nome: 'Maria Teste da Silva', documento: null, pagadores: [], arquivado: false, total_centavos: 240000, criado_em: '2026-12-01T12:00:00.000Z' } }];

  const repetido = await lancarPelaConversa({ bytes, nome: 'pix.jpg', leitura: lido(), estado, agora });
  assert.equal(repetido.resumo.repetido, true);
  assert.equal(doTipo(repetido.ops, 'lancamentos').length, 0, 'o mesmo arquivo não vira outro lançamento');

  const outro = await lancarPelaConversa({
    bytes: arquivoDeTeste({ outro: 1 }), nome: 'pix2.jpg', estado, agora,
    leitura: lido({ valor: '400,00', id_transacao: 'E00000000202612281731ABCDE012399', hora_pagamento: '14:31:00' }),
  });
  assert.equal(outro.resumo.estado, 'amarelo');
  assert.equal(outro.resumo.cliente_sugerido, 'Maria Teste da Silva');
  assert.equal(doTipo(outro.ops, 'ajustes').length, 0, 'sem --ajustes, os Ajustes guardados não são tocados');
});
