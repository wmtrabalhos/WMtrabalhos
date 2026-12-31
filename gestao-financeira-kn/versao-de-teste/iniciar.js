// VERSÃO DE TESTE — ponto de entrada.
// É a MESMA ferramenta (mesmas etapas em src/, mesmas telas em js/). Só quatro coisas mudam, todas aqui:
//   1. o "servidor" roda dentro da própria página (o roteador é chamado direto, sem internet);
//   2. os dados ficam guardados no próprio artefato (gaveta-espelhada.js) em vez do banco da hospedagem;
//   3. a leitura do comprovante é feita pelo Claude da conta de quem está usando (leitor-pagina.js);
//   4. o recibo é baixado pelo recurso de downloads do artefato, e não há botão de imprimir.
// Não há senha: quem pode abrir o artefato pode usar.

import { rotear } from '../src/roteador.js';
import { usarTransporte, usarArquivos, usarSalvar } from '../js/api.js';
import { criarGavetaEspelhada } from './gaveta-espelhada.js';
import { criarLeitorDaPagina } from './leitor-pagina.js';
import { pdfParaImagem } from './pdf-para-imagem.js';

const faixa = document.getElementById('faixa-teste');
const faixaTexto = document.getElementById('faixa-teste-texto');
function dizer(texto, problema) {
  if (faixaTexto) faixaTexto.textContent = texto;
  if (faixa) faixa.classList.toggle('problema', !!problema);
}

const comPrazo = (promessa, ms) => Promise.race([promessa, new Promise((_, falhar) => setTimeout(() => falhar(new Error('prazo')), ms))]);
const usar = (nome) => (window.claude && typeof window.claude.use === 'function'
  ? comPrazo(window.claude.use(nome), 12000).catch(() => null)
  : Promise.resolve(null));

const [db, assets, sample, downloads] = await Promise.all([usar('db'), usar('assets'), usar('sample'), usar('downloads')]);

let gaveta;
let guarda = 'sim';
try {
  gaveta = await criarGavetaEspelhada({ db, assets, aoFalhar: () => dizer('Uma alteração não pôde ser guardada. Recarregue a página antes de continuar.', true) });
  if (!gaveta.persistente) guarda = 'nao';
} catch (_) {
  // Não deu para abrir o que já estava guardado. Segue só na memória e NÃO grava nada, para não passar por cima do que existe.
  gaveta = await criarGavetaEspelhada({ db: null, assets: null });
  guarda = 'erro';
}
const leitor = await criarLeitorDaPagina(sample);

const partes = [];
if (guarda === 'sim') partes.push('os dados ficam guardados neste artefato');
if (guarda === 'nao') partes.push('SEM guarda de dados: o que você lançar some ao fechar a página');
if (guarda === 'erro') partes.push('não foi possível abrir os dados já guardados; o que você lançar agora NÃO será guardado — recarregue a página');
partes.push(leitor ? 'a leitura é feita pelo Claude da sua conta' : 'leitura automática indisponível: preencha os dados à mão');
if (guarda === 'sim' && !gaveta.guardaArquivos) partes.push('as imagens dos comprovantes valem só até fechar a página');
const frase = partes.join(' · ') + '.';
dizer(frase[0].toUpperCase() + frase.slice(1), guarda !== 'sim');

const BASE = 'https://gfkn.teste';
const amb = () => ({
  gaveta,
  leitor,
  agora: () => new Date(),
  config: {},
  depois: (promessa) => { Promise.resolve(promessa).catch(() => {}); },
  quem: null,
  acesso_externo: { nome: 'Você' },
});

// PDF vira imagem antes de entrar: a leitura pela página só aceita imagem, e assim o comprovante também aparece na tela.
async function prepararEnvio(formulario) {
  const novo = new FormData();
  for (const [chave, valor] of formulario.entries()) {
    if (valor instanceof File && (valor.type === 'application/pdf' || /\.pdf$/i.test(valor.name))) {
      let imagem = null;
      try { imagem = await pdfParaImagem(valor); } catch (_) { /* segue com o PDF: entra em amarelo para preencher à mão */ }
      novo.append(chave, imagem || valor, (imagem || valor).name);
    } else if (valor instanceof File) novo.append(chave, valor, valor.name);
    else novo.append(chave, valor);
  }
  return novo;
}

usarTransporte(async (metodo, caminho, corpo) => {
  const opcoes = { method: metodo, headers: { 'X-GFKN': '1' } };
  if (corpo instanceof FormData) opcoes.body = await prepararEnvio(corpo);
  else if (corpo !== undefined) { opcoes.body = JSON.stringify(corpo); opcoes.headers['Content-Type'] = 'application/json'; }
  return rotear(new Request(BASE + caminho, opcoes), amb());
});

const enderecos = new Map();
usarArquivos(async (id) => {
  if (enderecos.has(id)) return enderecos.get(id);
  const resposta = await rotear(new Request(BASE + '/api/arquivos/' + encodeURIComponent(id), { headers: { 'X-GFKN': '1' } }), amb());
  if (!resposta.ok) throw new Error('arquivo não encontrado');
  const blob = await resposta.blob();
  const achado = { url: URL.createObjectURL(blob), tipo: blob.type };
  enderecos.set(id, achado);
  return achado;
});

// Recibo: dentro do Claude a página não pode iniciar um download comum nem imprimir.
// Baixar (PDF ou imagem) passa pelo recurso de downloads do artefato, que pede a confirmação de quem está usando;
// se ele não estiver disponível, os botões de baixar não aparecem (copiar o texto e a imagem continuam).
usarSalvar(downloads ? (nome, blob) => downloads.save({ filename: nome, data: blob }) : null, { salvar: !!downloads, imprimir: false, instalar: false });

const painel = await import('../js/app.js');
painel.iniciar();
