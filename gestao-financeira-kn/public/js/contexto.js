// PAINEL — o que as telas compartilham: o mês escolhido e as ações que uma tela pede à outra.
import { mesAtual } from './ui.js';

export const ctx = {
  mes: mesAtual(),          // mês mostrado no painel, nos lançamentos e nas saídas
  estado: null,             // resposta de /api/estado
  atualizar: async () => {}, // redesenha a tela atual e as janelas abertas (preenchido em app.js)
  abrirLancamento: () => {},// preenchido em tela-lancamentos.js
  abrirCliente: () => {},   // preenchido em tela-clientes.js
  novoCliente: () => {},    // preenchido em tela-clientes.js
  enviarComprovantes: () => {}, // preenchido em tela-lancamentos.js
  lancarAMao: () => {},     // preenchido em tela-lancamentos.js
  filtrarLancamentos: () => {}, // preenchido em tela-lancamentos.js (abre a lista já filtrada)
  abrirRecibo: () => {},    // preenchido em tela-recibo.js
};
