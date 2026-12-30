// APOIO DOS TESTES — monta uma ferramenta inteira em memória, com relógio controlado
// e leitor simulado. Todos os nomes, documentos e valores daqui são fictícios.

import { rotear } from '../src/roteador.js';
import { criarGavetaMemoria } from '../src/base/gaveta-memoria.js';
import { criarLeitorSimulado } from '../src/processos/a-recebimento/a3-leitor-simulado.js';

export const SENHA = 'senha-de-teste-123';
export const CHAVE = 'chave-de-instalacao-teste';
export const CNPJ_ESCRITORIO = '12.345.678/0001-90';

// Arquivo falso: começa com os bytes de um JPEG (ou PDF) e carrega a "leitura" que o leitor simulado devolve.
export function arquivoDeTeste(leitura, tipo = 'jpeg') {
  const cabeca = tipo === 'pdf' ? [0x25, 0x50, 0x44, 0x46, 0x2d] : tipo === 'png' ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] : [0xff, 0xd8, 0xff, 0xe0];
  const texto = new TextEncoder().encode(leitura ? `LEITURA-DE-TESTE${JSON.stringify(leitura)}FIM` : 'sem leitura');
  const bytes = new Uint8Array(cabeca.length + texto.length);
  bytes.set(cabeca, 0);
  bytes.set(texto, cabeca.length);
  return bytes;
}

// Pix fictício pago ao escritório em 28/12/2026 às 14:30 (17:30 UTC).
export function pixDeTeste(extra = {}) {
  return {
    tipo: 'pix', situacao: 'efetivado', valor: '800,00',
    data_pagamento: '2026-12-28', hora_pagamento: '14:30:10',
    recebedor_nome: 'Escritório Exemplo Advocacia', recebedor_documento: CNPJ_ESCRITORIO, recebedor_instituicao: 'Banco Exemplo',
    pagador_nome: 'Maria Teste da Silva', pagador_documento: '***.111.222-**', pagador_instituicao: 'Banco Fictício',
    id_transacao: 'E00000000202612281730ABCDE012345', confianca: 'alta',
    ...extra,
  };
}

export function criarFerramenta({ leitor, agora, config } = {}) {
  const gaveta = criarGavetaMemoria();
  const relogio = { agora: new Date(agora || '2026-12-30T15:00:00Z') };
  const estado = { cookie: null, leitor: leitor === undefined ? criarLeitorSimulado() : leitor, buscar: null, pendentes: [] };
  const cfg = { CHAVE_INSTALACAO: CHAVE, ...(config || {}) };

  function amb() {
    return {
      gaveta, leitor: estado.leitor, agora: () => new Date(relogio.agora), config: cfg, quem: null,
      buscar: estado.buscar || undefined,
      depois: (p) => estado.pendentes.push(p),
    };
  }

  async function pedir(metodo, caminho, corpo, { semCabecalho, cookie, cabecalhos } = {}) {
    const headers = { ...(cabecalhos || {}) };
    if (!semCabecalho) headers['X-GFKN'] = '1';
    const c = cookie === undefined ? estado.cookie : cookie;
    if (c) headers.Cookie = c;
    let body;
    if (corpo instanceof FormData || corpo instanceof Uint8Array || typeof corpo === 'string') body = corpo;
    else if (corpo !== undefined) { body = JSON.stringify(corpo); headers['Content-Type'] = 'application/json'; }
    const resposta = await rotear(new Request('https://teste.local' + caminho, { method: metodo, headers, body }), amb());
    await Promise.all(estado.pendentes.splice(0));
    const set = resposta.headers.get('Set-Cookie');
    if (set && cookie === undefined) estado.cookie = set.split(';')[0].endsWith('=') ? null : set.split(';')[0];
    const tipo = resposta.headers.get('Content-Type') || '';
    const dados = tipo.includes('json') ? await resposta.json() : await resposta.arrayBuffer();
    return { status: resposta.status, dados, cookie: set, resposta };
  }

  async function instalar() {
    const r = await pedir('POST', '/api/instalar', { chave: CHAVE, nome: 'Dona Teste', senha: SENHA });
    if (r.status !== 200) throw new Error('instalação falhou: ' + JSON.stringify(r.dados));
    await pedir('PUT', '/api/ajustes', { nome_escritorio: 'Escritório Exemplo', favorecidos: [{ apelido: 'Conta do escritório', nome: 'Escritório Exemplo Advocacia', documento: CNPJ_ESCRITORIO }] });
  }

  async function enviarArquivo(leitura, { tipo, legenda, nome } = {}) {
    const f = new FormData();
    f.append('arquivo', new File([arquivoDeTeste(leitura, tipo)], nome || 'comprovante.jpg'));
    if (legenda) f.append('legenda', legenda);
    return pedir('POST', '/api/lancamentos/arquivo', f);
  }

  return {
    gaveta, relogio, estado, amb, pedir, instalar, enviarArquivo,
    avancar(ms) { relogio.agora = new Date(relogio.agora.getTime() + ms); },
    // a sessão vence em 30 dias: depois de um salto grande no relógio, entra de novo
    async irPara(instante) { relogio.agora = new Date(instante); await pedir('POST', '/api/entrar', { senha: SENHA }); },
    async criarCliente(campos) { return (await pedir('POST', '/api/clientes', campos)).dados; },
  };
}

export const DIA = 24 * 3600 * 1000;
