// BASE — Coleções do banco de dados ("gavetas").
// Cada registro é um objeto com "id" e "criado_em". Os campos em "indices" podem
// ser usados para filtrar em gaveta.listar(); "unicos" não podem se repetir.
//
// Para criar um campo de filtro novo: acrescente aqui e suba o número de VERSAO_ESQUEMA
// (a gaveta do Cloudflare cria a coluna que faltar na próxima vez que rodar).

export const VERSAO_ESQUEMA = 1;

export const COLECOES = {
  lancamentos: { indices: ['estado', 'mes', 'cliente_id', 'id_transacao'], unicos: ['id_transacao'] },
  clientes: { indices: [], unicos: [] },
  saidas: { indices: ['mes'], unicos: [] },
  arquivos: { indices: ['sha256'], unicos: [] },
  historico: { indices: ['alvo_id'], unicos: [] },
  ocorrencias: { indices: [], unicos: [] },
  sessoes: { indices: [], unicos: [] },
  ajustes: { indices: [], unicos: [] },
  entradas: { indices: [], unicos: [] },
};

export function conferirColecao(nome) {
  const c = COLECOES[nome];
  if (!c) throw new Error('Coleção desconhecida: ' + nome);
  return c;
}

// Valor de índice sempre como texto (ou null), igual em todas as gavetas.
export function valorIndice(v) {
  if (v === null || v === undefined || v === '') return null;
  return String(v);
}

export function conferirFiltro(nome, filtro) {
  const c = conferirColecao(nome);
  for (const campo of Object.keys(filtro || {})) {
    if (!c.indices.includes(campo)) throw new Error(`Filtro "${campo}" não existe na coleção "${nome}"`);
  }
}

// Ordem padrão das listas: mais novo primeiro.
export function maisNovoPrimeiro(a, b) {
  if (a.criado_em === b.criado_em) return a.id < b.id ? 1 : -1;
  return a.criado_em < b.criado_em ? 1 : -1;
}
