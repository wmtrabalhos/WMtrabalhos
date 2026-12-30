// PROCESSO A — RECEBIMENTO · ETAPA A3 — LEITOR SIMULADO (somente para testes)
// Não lê nada de verdade. Serve para testar as outras etapas sem gastar com a leitura real.
// Só é usado quando a variável LEITOR vale "simulado" (arquivo .dev.vars, no computador de quem testa).
//
// Como funciona: se o arquivo (ou o texto) contiver o trecho  LEITURA-DE-TESTE{...json...}FIM
// o leitor devolve esse JSON como se tivesse lido o comprovante. Sem o trecho, responde
// "não é comprovante".

const MARCA = /LEITURA-DE-TESTE(\{[\s\S]*?\})FIM/;

const VAZIO = {
  eh_comprovante: false, tipo: 'outro', situacao: 'indefinido', valor: null,
  data_pagamento: null, hora_pagamento: null,
  recebedor_nome: null, recebedor_documento: null, recebedor_instituicao: null,
  pagador_nome: null, pagador_documento: null, pagador_instituicao: null,
  id_transacao: null, observacao: null, confianca: 'alta', duvida: null,
};

export function criarLeitorSimulado() {
  return {
    nome: 'simulado',
    async ler({ arquivo, texto, legenda }) {
      let fonte = '';
      if (arquivo) fonte += new TextDecoder('utf-8', { fatal: false }).decode(arquivo.bytes);
      if (texto) fonte += '\n' + texto;
      if (legenda) fonte += '\n' + legenda;
      const m = MARCA.exec(fonte);
      if (m) return { ...VAZIO, eh_comprovante: true, tipo: 'pix', situacao: 'efetivado', ...JSON.parse(m[1]) };
      // nota de dinheiro simples: "dinheiro 500 Maria Silva"
      const nota = /^\s*dinheiro\s+([\d.,]+)\s+(.+)$/i.exec(texto || '');
      if (nota) return { ...VAZIO, eh_comprovante: true, tipo: 'dinheiro', situacao: 'efetivado', valor: nota[1], pagador_nome: nota[2].trim() };
      return { ...VAZIO };
    },
  };
}
