// FERRAMENTA — gera comprovantes FICTÍCIOS para testar (pasta testes/amostras).
// Nenhum dado é real: banco, nomes, documentos e códigos foram inventados, e cada
// amostra traz a faixa "AMOSTRA DE TESTE — SEM VALOR".
//
// Cada arquivo carrega, escondido no final, o trecho que o leitor simulado usa
// (LEITOR=simulado). Com o leitor de verdade, o que vale é o que está escrito na imagem.
//
// Uso: node ferramentas/gerar-amostras.js     (precisa do Playwright instalado na máquina)

import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const pasta = fileURLToPath(new URL('../testes/amostras/', import.meta.url));

const ESCRITORIO = { nome: 'Escritório Exemplo Advocacia', documento: '12.345.678/0001-90', instituicao: 'Banco Fictício S.A.' };

export const AMOSTRAS = [
  {
    arquivo: 'amostra-1-pix-ok.png', titulo: 'Comprovante de Pix', situacao: 'Pagamento realizado',
    leitura: { tipo: 'pix', situacao: 'efetivado', valor: '800,00', data_pagamento: '2026-12-28', hora_pagamento: '14:30:10',
      recebedor_nome: ESCRITORIO.nome, recebedor_documento: ESCRITORIO.documento, recebedor_instituicao: ESCRITORIO.instituicao,
      pagador_nome: 'Maria Teste da Silva', pagador_documento: '***.111.222-**', pagador_instituicao: 'Banco Modelo',
      id_transacao: 'E00000000202612281730ABCDE012345', observacao: 'Honorários parcela 1', confianca: 'alta' },
  },
  {
    arquivo: 'amostra-2-pix-outra-conta.png', titulo: 'Comprovante de Pix', situacao: 'Pagamento realizado',
    leitura: { tipo: 'pix', situacao: 'efetivado', valor: '450,00', data_pagamento: '2026-12-29', hora_pagamento: '11:12:40',
      recebedor_nome: 'Outra Empresa Ltda', recebedor_documento: '98.765.432/0001-10', recebedor_instituicao: 'Banco Modelo',
      pagador_nome: 'João Exemplo Souza', pagador_documento: '***.333.444-**', pagador_instituicao: 'Banco Fictício S.A.',
      id_transacao: 'E00360305202612291412XYZ12345678', confianca: 'alta' },
  },
  {
    arquivo: 'amostra-3-agendamento.png', titulo: 'Comprovante de AGENDAMENTO de Pix', situacao: 'Agendado — ainda não pago',
    leitura: { tipo: 'pix', situacao: 'agendado', valor: '600,00', data_pagamento: '2027-01-05', hora_pagamento: null,
      recebedor_nome: ESCRITORIO.nome, recebedor_documento: ESCRITORIO.documento, recebedor_instituicao: ESCRITORIO.instituicao,
      pagador_nome: 'Maria Teste da Silva', pagador_documento: '***.111.222-**', pagador_instituicao: 'Banco Modelo',
      id_transacao: null, confianca: 'alta' },
  },
  {
    arquivo: 'amostra-4-pix.pdf', titulo: 'Comprovante de Pix', situacao: 'Pagamento realizado',
    leitura: { tipo: 'pix', situacao: 'efetivado', valor: '1.250,00', data_pagamento: '2026-12-26', hora_pagamento: '09:05:33',
      recebedor_nome: ESCRITORIO.nome, recebedor_documento: ESCRITORIO.documento, recebedor_instituicao: ESCRITORIO.instituicao,
      pagador_nome: 'Pedro Parente Fictício', pagador_documento: '***.555.666-**', pagador_instituicao: 'Banco Modelo',
      id_transacao: 'E18236120202612261205PDF00000001', observacao: 'Pagamento do Joao', confianca: 'alta' },
  },
];

const esc = (t) => String(t ?? '—').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const dataBR = (d) => (d ? d.split('-').reverse().join('/') : '—');

function pagina(a) {
  const l = a.leitura;
  const linha = (r, v) => `<tr><th>${esc(r)}</th><td>${esc(v)}</td></tr>`;
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
    body{margin:0;font:15px/1.45 Arial,Helvetica,sans-serif;color:#1c2430;background:#fff}
    .folha{width:420px;padding:26px 26px 30px;position:relative;overflow:hidden}
    .banco{font-weight:700;color:#3b4a5e;letter-spacing:.04em;font-size:12px;text-transform:uppercase}
    h1{font-size:19px;margin:6px 0 2px} .sit{color:#44546a;font-size:13px}
    .valor{font-size:30px;font-weight:700;margin:16px 0 4px} h2{font-size:12px;text-transform:uppercase;color:#6a7a90;margin:16px 0 4px;letter-spacing:.05em}
    table{border-collapse:collapse;width:100%} th{text-align:left;font-weight:400;color:#5c6b80;width:38%;padding:3px 0;vertical-align:top} td{padding:3px 0;word-break:break-word}
    .faixa{position:absolute;left:-70px;top:150px;width:580px;text-align:center;transform:rotate(-24deg);font-size:21px;font-weight:700;color:rgba(200,40,40,.24);border:3px solid rgba(200,40,40,.24);padding:6px 0;letter-spacing:.06em}
    .rodape{margin-top:18px;font-size:11px;color:#7a889b}
  </style><div class="folha">
    <div class="faixa">AMOSTRA DE TESTE — SEM VALOR</div>
    <div class="banco">Banco Fictício S.A.</div><h1>${esc(a.titulo)}</h1><div class="sit">${esc(a.situacao)}</div>
    <div class="valor">R$ ${esc(l.valor)}</div>
    <table>${linha(l.situacao === 'agendado' ? 'Agendado para' : 'Data do pagamento', dataBR(l.data_pagamento) + (l.hora_pagamento ? ' às ' + l.hora_pagamento : ''))}
    ${l.id_transacao ? linha('ID da transação', l.id_transacao) : ''}${l.observacao ? linha('Descrição', l.observacao) : ''}</table>
    <h2>Quem recebeu</h2><table>${linha('Nome', l.recebedor_nome)}${linha('CPF/CNPJ', l.recebedor_documento)}${linha('Instituição', l.recebedor_instituicao)}</table>
    <h2>Quem pagou</h2><table>${linha('Nome', l.pagador_nome)}${linha('CPF/CNPJ', l.pagador_documento)}${linha('Instituição', l.pagador_instituicao)}</table>
    <div class="rodape">Documento fictício, gerado para teste da ferramenta. Não comprova pagamento algum.</div>
  </div>`;
}

export async function gerarAmostras() {
  await mkdir(pasta, { recursive: true });
  const navegador = await chromium.launch();
  const page = await navegador.newPage({ viewport: { width: 472, height: 700 }, deviceScaleFactor: 2 });
  const caminhos = [];
  for (const a of AMOSTRAS) {
    await page.setContent(pagina(a));
    const bytes = a.arquivo.endsWith('.pdf')
      ? await page.pdf({ width: '472px', height: '720px', printBackground: true })
      : await page.locator('.folha').screenshot({ type: 'png' });
    const marca = Buffer.from(`\nLEITURA-DE-TESTE${JSON.stringify(a.leitura)}FIM\n`, 'utf8');
    await writeFile(pasta + a.arquivo, Buffer.concat([bytes, marca]));
    caminhos.push(pasta + a.arquivo);
  }
  await navegador.close();
  return caminhos;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const feitos = await gerarAmostras();
  console.log('Amostras geradas:\n' + feitos.join('\n'));
}
