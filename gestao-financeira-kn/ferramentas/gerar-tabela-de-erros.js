// FERRAMENTA — gera docs/CODIGOS-DE-ERRO.md a partir do catálogo em src/erros.js.
// Rode sempre que criar ou mudar um código:  npm run docs:erros
// (um teste automático confere se a tabela está em dia com o catálogo)

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CATALOGO, ETAPAS } from '../src/erros.js';

export function montarTabela() {
  const linhas = [
    '# Códigos de erro',
    '',
    '> Arquivo gerado por `npm run docs:erros` a partir de `src/erros.js`. Não edite à mão.',
    '',
    'Todo erro que a ferramenta mostra traz um código, por exemplo **A3-02**.',
    '',
    '- A **letra** é o processo: **A** recebimento, **B** clientes, **C** caixa, **D** acesso, **Z** base.',
    '- A letra com o **primeiro número** é a etapa (A3 = leitura do comprovante).',
    '- O número depois do traço é o problema específico dentro da etapa.',
    '',
    'Onde o código aparece: no aviso vermelho da tela (“… · código A3-02”) e, para falhas internas,',
    'na lista **Ajustes → Ocorrências**, junto com o arquivo da etapa.',
    '',
    'Como usar: ache o código abaixo, abra o arquivo indicado e leia o cabeçalho dele — cada arquivo',
    'de etapa começa explicando o que entra, o que sai e o que mudar. O passo a passo completo de cada',
    'etapa está em [MAPA-DAS-ETAPAS.md](MAPA-DAS-ETAPAS.md).',
    '',
  ];
  let processoAtual = '';
  for (const [etapa, info] of Object.entries(ETAPAS)) {
    const codigos = Object.entries(CATALOGO).filter(([c]) => c.startsWith(etapa + '-'));
    if (info.processo !== processoAtual) { processoAtual = info.processo; linhas.push(`## Processo ${info.processo}`, ''); }
    linhas.push(`### ${etapa} — ${info.nome}`, '');
    if (!codigos.length) { linhas.push('Esta etapa não gera erros: quando algo não bate, ela produz um aviso no lançamento ou simplesmente não sugere nada.', ''); continue; }
    linhas.push('| Código | O que a pessoa vê | O que costuma causar | Onde mexer |', '|---|---|---|---|');
    for (const [codigo, e] of codigos) linhas.push(`| **${codigo}** | ${e.texto} | ${e.causa} | \`${e.arquivo}\` |`);
    linhas.push('');
  }
  linhas.push('## Erro de rede', '',
    'O aviso “Sem conexão com a ferramenta” (código **REDE**) não vem do servidor: o aparelho não conseguiu falar com a ferramenta.',
    'Confira a internet. Se persistir com internet funcionando, a hospedagem está fora do ar.', '');
  return linhas.join('\n');
}

const destino = fileURLToPath(new URL('../docs/CODIGOS-DE-ERRO.md', import.meta.url));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(destino, montarTabela());
  console.log('Tabela gerada em docs/CODIGOS-DE-ERRO.md');
}
