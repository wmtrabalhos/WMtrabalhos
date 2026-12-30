// Imitação do banco D1 do Cloudflare usando o SQLite que vem no Node.
// Serve só para testar a gaveta-d1.js sem precisar do Cloudflare.
// O teste de ponta a ponta (ferramentas/teste-de-ponta-a-ponta.js) usa o D1 de verdade do "wrangler dev".

import { DatabaseSync } from 'node:sqlite';

export function d1DeTeste() {
  const banco = new DatabaseSync(':memory:');

  function preparar(sql, valores = []) {
    const executar = (modo) => {
      const st = banco.prepare(sql);
      const args = valores.map((v) => (v instanceof Uint8Array ? v : v === undefined ? null : v));
      if (modo === 'all') return { results: st.all(...args), meta: {} };
      if (modo === 'first') return st.get(...args) ?? null;
      const r = st.run(...args);
      return { meta: { changes: Number(r.changes) } };
    };
    return {
      bind: (...v) => preparar(sql, v),
      first: async () => executar('first'),
      all: async () => executar('all'),
      run: async () => executar('run'),
    };
  }

  return {
    prepare: (sql) => preparar(sql),
    batch: async (lista) => { const saida = []; for (const st of lista) saida.push(await st.run()); return saida; },
  };
}
