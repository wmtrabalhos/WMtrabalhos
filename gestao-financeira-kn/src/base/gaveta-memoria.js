// BASE — Gaveta em memória. Usada nos testes e como modelo do que toda gaveta precisa fazer:
//   ler, criar, gravar, apagar, listar, gravarBlob, lerBlob, apagarBlob.
// A gaveta do Cloudflare (gaveta-d1.js) tem exatamente o mesmo comportamento.

import { Falha } from '../erros.js';
import { COLECOES, conferirColecao, conferirFiltro, valorIndice, maisNovoPrimeiro } from './colecoes.js';

const copiar = (o) => JSON.parse(JSON.stringify(o));

export function criarGavetaMemoria() {
  const dados = {};
  for (const nome of Object.keys(COLECOES)) dados[nome] = new Map();
  const blobs = new Map();

  function conferirUnicos(nome, doc) {
    for (const campo of conferirColecao(nome).unicos) {
      const v = valorIndice(doc[campo]);
      if (v === null) continue;
      for (const outro of dados[nome].values()) {
        if (outro.id !== doc.id && valorIndice(outro[campo]) === v) throw new Falha('Z1-02', `${nome}.${campo}`);
      }
    }
  }

  return {
    tipo: 'memoria',

    async ler(nome, id) {
      conferirColecao(nome);
      const doc = dados[nome].get(String(id));
      return doc ? copiar(doc) : null;
    },

    // Cria somente se o id ainda não existir. Devolve true se criou, false se já existia.
    async criar(nome, doc) {
      conferirColecao(nome);
      if (dados[nome].has(String(doc.id))) return false;
      conferirUnicos(nome, doc);
      dados[nome].set(String(doc.id), copiar(doc));
      return true;
    },

    // Cria ou substitui.
    async gravar(nome, doc) {
      conferirColecao(nome);
      conferirUnicos(nome, doc);
      dados[nome].set(String(doc.id), copiar(doc));
    },

    async apagar(nome, id) {
      conferirColecao(nome);
      dados[nome].delete(String(id));
    },

    async listar(nome, filtro = {}, opcoes = {}) {
      conferirFiltro(nome, filtro);
      let lista = [...dados[nome].values()].filter((doc) =>
        Object.entries(filtro).every(([campo, valor]) => valorIndice(doc[campo]) === valorIndice(valor)));
      lista.sort(maisNovoPrimeiro);
      if (opcoes.limite) lista = lista.slice(0, opcoes.limite);
      return lista.map(copiar);
    },

    async gravarBlob(id, bytes) { blobs.set(String(id), new Uint8Array(bytes)); },
    async lerBlob(id) { const b = blobs.get(String(id)); return b ? new Uint8Array(b) : null; },
    async apagarBlob(id) { blobs.delete(String(id)); },
  };
}
