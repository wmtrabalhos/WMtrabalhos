// PAINEL — conversa com o servidor.
// Todas as telas usam api(); nenhuma chama fetch direto. Assim, trocar o caminho
// (por exemplo, para a versão de teste que roda dentro da página) é mexer só aqui.

export class ErroApi extends Error {
  constructor(status, erro) {
    super((erro && erro.mensagem) || 'Não foi possível concluir.');
    this.status = status;
    this.codigo = (erro && erro.codigo) || 'Z0-01';
    this.etapa = (erro && erro.etapa) || 'Z0';
  }
}

// Transporte padrão: o servidor da própria ferramenta.
let transporte = (metodo, caminho, corpo) => {
  const opcoes = { method: metodo, headers: { 'X-GFKN': '1' }, credentials: 'same-origin' };
  if (corpo instanceof FormData) opcoes.body = corpo;
  else if (corpo !== undefined) { opcoes.body = JSON.stringify(corpo); opcoes.headers['Content-Type'] = 'application/json'; }
  return fetch(caminho, opcoes);
};

let aoPerderSessao = null;
export function usarTransporte(fn) { transporte = fn; }
export function quandoPerderSessao(fn) { aoPerderSessao = fn; }

export async function api(metodo, caminho, corpo) {
  let resposta;
  try {
    resposta = await transporte(metodo, caminho, corpo);
  } catch (_) {
    throw new ErroApi(0, { codigo: 'REDE', etapa: 'rede', mensagem: 'Sem conexão com a ferramenta. Confira a internet e tente de novo.' });
  }
  let dados = null;
  try { dados = await resposta.json(); } catch (_) { /* resposta sem JSON */ }
  if (!resposta.ok) {
    const erro = new ErroApi(resposta.status, dados && dados.erro);
    if (erro.codigo === 'D1-07' && aoPerderSessao) aoPerderSessao();
    throw erro;
  }
  return dados;
}

// Endereço para mostrar um comprovante guardado. Devolve { url, tipo }.
let obterArquivo = async (id) => ({ url: '/api/arquivos/' + encodeURIComponent(id), tipo: null });
export function usarArquivos(fn) { obterArquivo = fn; }
export function arquivo(id) { return obterArquivo(id); }

// Entregar à pessoa um arquivo gerado na tela (o recibo em PDF ou em imagem).
// Padrão: o download do próprio navegador. A versão de teste troca por outro caminho.
let salvar = async (nome, blob) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome; a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
// O que o lugar onde a ferramenta roda consegue fazer. A tela esconde o botão do que não dá.
const pode = { salvar: true, imprimir: true, instalar: true };
export function usarSalvar(fn, capacidades) {
  if (fn) salvar = fn;
  Object.assign(pode, capacidades || {});
}
export function salvarArquivo(nome, blob) { return salvar(nome, blob); }
export function consegue(o_que) { return !!pode[o_que]; }
