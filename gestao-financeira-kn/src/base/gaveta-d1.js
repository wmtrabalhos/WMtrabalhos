// BASE — Gaveta no Cloudflare (banco D1). Mesmo comportamento da gaveta em memória.
// Cada coleção vira uma tabela: id, criado_em, uma coluna por índice e "dados" (o registro em JSON).
// As tabelas são criadas sozinhas na primeira vez que a ferramenta roda (não há passo de migração).

import { Falha } from '../erros.js';
import { COLECOES, VERSAO_ESQUEMA, conferirColecao, conferirFiltro, valorIndice } from './colecoes.js';

const PEDACO = 900 * 1024; // arquivos são guardados em pedaços de até 900 KB (limite de linha do D1: 2 MB)
const preparadas = new WeakMap();

function comandosDeCriacao() {
  const cmds = [];
  for (const [nome, c] of Object.entries(COLECOES)) {
    const colunas = c.indices.map((i) => `, ${i} TEXT`).join('');
    cmds.push(`CREATE TABLE IF NOT EXISTS ${nome} (id TEXT PRIMARY KEY, criado_em TEXT NOT NULL${colunas}, dados TEXT NOT NULL)`);
    cmds.push(`CREATE INDEX IF NOT EXISTS ${nome}_criado ON ${nome} (criado_em)`);
    for (const i of c.indices) {
      const unico = c.unicos.includes(i);
      cmds.push(`CREATE ${unico ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS ${nome}_${i} ON ${nome} (${i})${unico ? ` WHERE ${i} IS NOT NULL` : ''}`);
    }
  }
  cmds.push('CREATE TABLE IF NOT EXISTS blobs (id TEXT NOT NULL, parte INTEGER NOT NULL, dados BLOB NOT NULL, PRIMARY KEY (id, parte))');
  cmds.push('CREATE TABLE IF NOT EXISTS esquema (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)');
  return cmds;
}

async function preparar(db) {
  if (preparadas.get(db)) return;
  try {
    let versao = null;
    try {
      const linha = await db.prepare("SELECT valor FROM esquema WHERE chave = 'versao'").first();
      versao = linha ? Number(linha.valor) : null;
    } catch (_) { versao = null; } // tabela ainda não existe
    if (versao !== VERSAO_ESQUEMA) {
      await db.batch(comandosDeCriacao().map((sql) => db.prepare(sql)));
      // colunas de índice acrescentadas depois da primeira instalação
      for (const [nome, c] of Object.entries(COLECOES)) {
        const info = await db.prepare(`PRAGMA table_info(${nome})`).all();
        const existentes = new Set((info.results || []).map((r) => r.name));
        for (const i of c.indices) {
          if (existentes.has(i)) continue;
          await db.prepare(`ALTER TABLE ${nome} ADD COLUMN ${i} TEXT`).run();
          await db.prepare(`UPDATE ${nome} SET ${i} = json_extract(dados, '$.${i}')`).run();
          await db.prepare(`CREATE INDEX IF NOT EXISTS ${nome}_${i} ON ${nome} (${i})`).run();
        }
      }
      await db.prepare("INSERT OR REPLACE INTO esquema (chave, valor) VALUES ('versao', ?)").bind(String(VERSAO_ESQUEMA)).run();
    }
    preparadas.set(db, true);
  } catch (e) {
    throw new Falha('Z1-01', e && e.message);
  }
}

function linhaDe(nome, doc) {
  const c = conferirColecao(nome);
  if (!doc || !doc.id || !doc.criado_em) throw new Error(`Registro de "${nome}" sem id ou criado_em`);
  const colunas = ['id', 'criado_em', ...c.indices, 'dados'];
  const valores = [String(doc.id), String(doc.criado_em), ...c.indices.map((i) => valorIndice(doc[i])), JSON.stringify(doc)];
  return { colunas, valores };
}

function traduzir(e) {
  const msg = String((e && e.message) || e);
  if (/UNIQUE constraint/i.test(msg)) return new Falha('Z1-02', msg);
  return new Falha('Z1-01', msg);
}

export function criarGavetaD1(db) {
  if (!db) throw new Falha('Z1-01', 'binding DB ausente');
  const pronto = () => preparar(db);

  return {
    tipo: 'd1',

    async ler(nome, id) {
      conferirColecao(nome);
      await pronto();
      try {
        const linha = await db.prepare(`SELECT dados FROM ${nome} WHERE id = ?`).bind(String(id)).first();
        return linha ? JSON.parse(linha.dados) : null;
      } catch (e) { throw traduzir(e); }
    },

    async criar(nome, doc) {
      const { colunas, valores } = linhaDe(nome, doc);
      await pronto();
      try {
        const r = await db.prepare(`INSERT INTO ${nome} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')}) ON CONFLICT(id) DO NOTHING`)
          .bind(...valores).run();
        return !!(r && r.meta && r.meta.changes > 0);
      } catch (e) { throw traduzir(e); }
    },

    async gravar(nome, doc) {
      const { colunas, valores } = linhaDe(nome, doc);
      await pronto();
      const atualiza = colunas.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
      try {
        await db.prepare(`INSERT INTO ${nome} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')}) ON CONFLICT(id) DO UPDATE SET ${atualiza}`)
          .bind(...valores).run();
      } catch (e) { throw traduzir(e); }
    },

    async apagar(nome, id) {
      conferirColecao(nome);
      await pronto();
      try { await db.prepare(`DELETE FROM ${nome} WHERE id = ?`).bind(String(id)).run(); } catch (e) { throw traduzir(e); }
    },

    async listar(nome, filtro = {}, opcoes = {}) {
      conferirFiltro(nome, filtro);
      await pronto();
      const onde = [];
      const valores = [];
      for (const [campo, valor] of Object.entries(filtro)) {
        const v = valorIndice(valor);
        if (v === null) onde.push(`${campo} IS NULL`);
        else { onde.push(`${campo} = ?`); valores.push(v); }
      }
      let sql = `SELECT dados FROM ${nome}${onde.length ? ' WHERE ' + onde.join(' AND ') : ''} ORDER BY criado_em DESC, id DESC`;
      if (opcoes.limite) sql += ` LIMIT ${Math.max(1, Math.floor(opcoes.limite))}`;
      try {
        const r = await db.prepare(sql).bind(...valores).all();
        return (r.results || []).map((l) => JSON.parse(l.dados));
      } catch (e) { throw traduzir(e); }
    },

    async gravarBlob(id, bytes) {
      await pronto();
      const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      try {
        await db.prepare('DELETE FROM blobs WHERE id = ?').bind(String(id)).run();
        for (let i = 0, parte = 0; i < u8.length || parte === 0; i += PEDACO, parte++) {
          const pedaco = u8.slice(i, i + PEDACO);
          await db.prepare('INSERT INTO blobs (id, parte, dados) VALUES (?, ?, ?)').bind(String(id), parte, pedaco).run();
          if (u8.length === 0) break;
        }
      } catch (e) { throw traduzir(e); }
    },

    async lerBlob(id) {
      await pronto();
      try {
        const r = await db.prepare('SELECT dados FROM blobs WHERE id = ? ORDER BY parte').bind(String(id)).all();
        const partes = (r.results || []).map((l) => new Uint8Array(l.dados));
        if (!partes.length) return null;
        const total = partes.reduce((n, p) => n + p.length, 0);
        const tudo = new Uint8Array(total);
        let pos = 0;
        for (const p of partes) { tudo.set(p, pos); pos += p.length; }
        return tudo;
      } catch (e) { throw traduzir(e); }
    },

    async apagarBlob(id) {
      await pronto();
      try { await db.prepare('DELETE FROM blobs WHERE id = ?').bind(String(id)).run(); } catch (e) { throw traduzir(e); }
    },
  };
}
