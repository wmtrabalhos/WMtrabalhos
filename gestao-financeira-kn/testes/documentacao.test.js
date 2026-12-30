// TESTES DA DOCUMENTAÇÃO — garantem que o registro por etapa continua batendo com o código.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CATALOGO, ETAPAS } from '../src/erros.js';
import { montarTabela } from '../ferramentas/gerar-tabela-de-erros.js';

const raiz = (p) => fileURLToPath(new URL('../' + p, import.meta.url));

test('todo código de erro pertence a uma etapa conhecida e aponta para um arquivo que existe', async () => {
  for (const [codigo, e] of Object.entries(CATALOGO)) {
    assert.ok(ETAPAS[codigo.split('-')[0]], `etapa de ${codigo}`);
    assert.ok(e.texto && e.causa && e.http, `campos de ${codigo}`);
    await access(raiz(e.arquivo));
  }
});

test('docs/CODIGOS-DE-ERRO.md está em dia com src/erros.js (rode "npm run docs:erros" se falhar)', async () => {
  assert.equal(await readFile(raiz('docs/CODIGOS-DE-ERRO.md'), 'utf8'), montarTabela());
});

test('o mapa das etapas cita todas as etapas e todos os códigos', async () => {
  const mapa = await readFile(raiz('docs/MAPA-DAS-ETAPAS.md'), 'utf8');
  for (const etapa of Object.keys(ETAPAS)) assert.ok(mapa.includes(`## ${etapa} —`) || mapa.includes(`### ${etapa} —`), 'falta a etapa ' + etapa);
  for (const codigo of Object.keys(CATALOGO)) assert.ok(mapa.includes(codigo), 'falta o código ' + codigo + ' no mapa');
});

test('todo código lançado no programa existe no catálogo', async () => {
  const { readdir } = await import('node:fs/promises');
  const arquivos = (await readdir(raiz('src'), { recursive: true })).filter((a) => a.endsWith('.js'));
  for (const a of arquivos) {
    const texto = await readFile(raiz('src/' + a), 'utf8');
    for (const m of texto.matchAll(/(?:falha|new Falha)\('([A-Z]\d-\d\d)'/g)) assert.ok(CATALOGO[m[1]], `${m[1]} usado em src/${a} não está no catálogo`);
  }
});
