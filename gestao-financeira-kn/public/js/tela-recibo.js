// PAINEL — PROCESSO A, ETAPA A8 (RECIBO): mostra o recibo de um pagamento confirmado e entrega
// do jeito que a dona precisar: copiar o texto, copiar a imagem (para colar no WhatsApp),
// baixar em PDF ou em imagem, ou imprimir.
//
// Os DADOS e o TEXTO do recibo vêm do servidor (src/processos/a-recebimento/a8-recibo.js).
// Aqui fica só o desenho: o papel na tela, a imagem e o PDF.
//
// PARA MUDAR A APARÊNCIA DO RECIBO: função papel() (tela e impressão) e função desenhar() (imagem e PDF).
import { api, salvarArquivo, consegue } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, avisar, abrirFolha, campo, botao, juntar, instanteBR, fecharFolhas } from './ui.js';

const assinaturaDe = (r) => [r.emitente.registro, r.emitente.documento].filter(Boolean).join(' · ');
const textoDoSaldo = (r) => (r.saldo.quitado
  ? `Contrato quitado: ${r.saldo.pago} de ${r.saldo.combinado}.`
  : `Situação do contrato: combinado ${r.saldo.combinado} · pago até aqui ${r.saldo.pago} · em aberto ${r.saldo.em_aberto}.`);
const nomeDoArquivo = (r, extensao) => `recibo-${r.numero.replace('/', '-')}.${extensao}`;

// ---------- O papel, na tela e na impressão
function papel(r) {
  const assinatura = assinaturaDe(r);
  const dado = (rotulo, valor) => el('div', {}, el('dt', { text: rotulo }), el('dd', { text: valor }));
  return el('article', { class: 'recibo-papel', 'aria-label': 'Recibo nº ' + r.numero },
    el('header', { class: 'recibo-topo' },
      el('div', { class: 'recibo-de' }, el('strong', { text: r.emitente.nome }), assinatura ? el('small', { text: assinatura }) : null),
      el('div', { class: 'recibo-numero' }, el('span', { text: 'Recibo' }), el('strong', { text: 'Nº ' + r.numero }))),
    el('div', { class: 'recibo-valor' }, el('span', { text: 'Valor' }), el('strong', { text: r.valor_formatado })),
    el('p', { class: 'recibo-texto' },
      r.emitente.nome, ' declara ter recebido de ', el('strong', { text: r.cliente.nome }),
      r.cliente.documento ? `, CPF/CNPJ ${r.cliente.documento}` : null,
      ', a importância de ', el('strong', { text: `${r.valor_formatado} (${r.valor_extenso})` }),
      ', referente a ', r.referente, '.'),
    el('dl', { class: 'recibo-dados' },
      dado('Data do pagamento', r.data_pagamento + (r.hora_pagamento ? ' às ' + r.hora_pagamento : '')),
      dado('Forma', r.forma),
      r.pago_por ? dado('Pago por', r.pago_por) : null,
      r.id_transacao ? dado('Código da transação', r.id_transacao) : null),
    r.saldo ? el('p', { class: 'recibo-saldo', text: textoDoSaldo(r) }) : null,
    el('p', { class: 'recibo-local', text: r.local_e_data + '.' }),
    el('div', { class: 'recibo-assinatura' }, el('span', { class: 'recibo-linha' }), el('strong', { text: r.emitente.nome }), assinatura ? el('small', { text: assinatura }) : null),
    el('footer', { class: 'recibo-rodape', text: `Recibo nº ${r.numero}, emitido em ${instanteBR(r.emitido_em)}.` }));
}

// ---------- A imagem (a mesma informação do papel, desenhada num quadro para virar PNG e PDF)
const LARGURA = 1240;
const MARGEM = 96;
const FONTE = '"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif';
const fonte = (px, peso = 400) => `${peso} ${px}px ${FONTE}`;
const TINTA = '#14212e', TINTA2 = '#55637a', LINHA = '#d7dde6', FUNDO2 = '#f1f4f8', MARCA = '#14273d';

// Escreve um parágrafo com trechos em negrito, quebrando as linhas na largura dada. Devolve o y seguinte.
function paragrafo(c, partes, x, y, largura, px, entrelinha, cor = TINTA) {
  c.fillStyle = cor;
  c.textAlign = 'left';
  let cx = x, cy = y;
  for (const [texto, negrito] of partes) {
    for (const pedaco of String(texto).split(/(\s+)/)) {
      if (!pedaco) continue;
      c.font = fonte(px, negrito ? 700 : 400);
      const larg = c.measureText(pedaco).width;
      if (/^\s+$/.test(pedaco)) { if (cx > x) cx += larg; continue; }
      if (cx + larg > x + largura && cx > x) { cx = x; cy += entrelinha; }
      c.fillText(pedaco, cx, cy);
      cx += larg;
    }
  }
  return cy + entrelinha;
}

function caixaRedonda(c, x, y, w, h, raio) {
  c.beginPath();
  c.moveTo(x + raio, y);
  c.arcTo(x + w, y, x + w, y + h, raio);
  c.arcTo(x + w, y + h, x, y + h, raio);
  c.arcTo(x, y + h, x, y, raio);
  c.arcTo(x, y, x + w, y, raio);
  c.closePath();
}

export function desenhar(r) {
  const rascunho = document.createElement('canvas');
  rascunho.width = LARGURA;
  rascunho.height = 2600;
  const c = rascunho.getContext('2d');
  const util = LARGURA - 2 * MARGEM;
  const direita = LARGURA - MARGEM;
  const assinatura = assinaturaDe(r);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, rascunho.width, rascunho.height);
  c.textBaseline = 'alphabetic';

  // topo: quem emite e o número
  let y = 130;
  c.textAlign = 'right';
  c.fillStyle = TINTA2; c.font = fonte(22, 700);
  c.fillText('RECIBO', direita, y - 34);
  c.fillStyle = MARCA; c.font = fonte(40, 700);
  c.fillText('Nº ' + r.numero, direita, y + 12);
  const larguraNumero = c.measureText('Nº ' + r.numero).width + 40;
  y = paragrafo(c, [[r.emitente.nome, true]], MARGEM, y - 12, util - larguraNumero, 34, 42, MARCA) - 42;
  if (assinatura) { y += 36; c.fillStyle = TINTA2; c.font = fonte(22); c.textAlign = 'left'; c.fillText(assinatura, MARGEM, y); }
  y += 44;
  c.fillStyle = LINHA; c.fillRect(MARGEM, y, util, 2);

  // valor
  y += 44;
  c.fillStyle = FUNDO2; caixaRedonda(c, MARGEM, y, util, 128, 22); c.fill();
  c.fillStyle = TINTA2; c.font = fonte(24, 700); c.textAlign = 'left';
  c.fillText('VALOR', MARGEM + 40, y + 74);
  c.fillStyle = MARCA; c.font = fonte(60, 700); c.textAlign = 'right';
  c.fillText(r.valor_formatado, direita - 40, y + 86);
  y += 128;

  // texto
  y += 80;
  y = paragrafo(c, [
    [r.emitente.nome + ' declara ter recebido de ', false], [r.cliente.nome, true],
    [(r.cliente.documento ? `, CPF/CNPJ ${r.cliente.documento}` : '') + ', a importância de ', false],
    [`${r.valor_formatado} (${r.valor_extenso})`, true],
    [`, referente a ${r.referente}.`, false],
  ], MARGEM, y, util, 30, 48);

  // dados do pagamento
  y += 30;
  const dados = [['Data do pagamento', r.data_pagamento + (r.hora_pagamento ? ' às ' + r.hora_pagamento : '')], ['Forma', r.forma]];
  if (r.pago_por) dados.push(['Pago por', r.pago_por]);
  const coluna = util / 2;
  dados.forEach(([rotulo, valor], i) => {
    const x = MARGEM + (i % 2) * coluna;
    const yy = y + Math.floor(i / 2) * 84;
    c.textAlign = 'left';
    c.fillStyle = TINTA2; c.font = fonte(20, 700); c.fillText(rotulo.toUpperCase(), x, yy);
    c.fillStyle = TINTA; c.font = fonte(27); c.fillText(valor, x, yy + 36);
  });
  y += Math.ceil(dados.length / 2) * 84;
  if (r.id_transacao) {
    c.fillStyle = TINTA2; c.font = fonte(20, 700); c.fillText('CÓDIGO DA TRANSAÇÃO', MARGEM, y);
    y = paragrafo(c, [[r.id_transacao, false]], MARGEM, y + 36, util, 25, 34) + 16;
  }
  if (r.saldo) {
    y += 8;
    c.fillStyle = LINHA; c.fillRect(MARGEM, y - 26, util, 2);
    y = paragrafo(c, [[textoDoSaldo(r), false]], MARGEM, y + 20, util, 24, 36, TINTA2);
  }

  // local, data e assinatura
  y += 40;
  y = paragrafo(c, [[r.local_e_data + '.', false]], MARGEM, y, util, 28, 40);
  y += 120;
  c.fillStyle = TINTA; c.fillRect(LARGURA / 2 - 280, y, 560, 2);
  c.textAlign = 'center';
  c.font = fonte(28, 700); c.fillText(r.emitente.nome, LARGURA / 2, y + 44, util);
  if (assinatura) { c.fillStyle = TINTA2; c.font = fonte(22); c.fillText(assinatura, LARGURA / 2, y + 78, util); }
  y += assinatura ? 130 : 96;

  // rodapé
  c.fillStyle = LINHA; c.fillRect(MARGEM, y, util, 2);
  c.fillStyle = TINTA2; c.font = fonte(20); c.textAlign = 'left';
  c.fillText(`Recibo nº ${r.numero}, emitido em ${instanteBR(r.emitido_em)}.`, MARGEM, y + 42);
  y += 96;

  // recorta na altura usada
  const tela = document.createElement('canvas');
  tela.width = LARGURA;
  tela.height = Math.min(rascunho.height, Math.ceil(y));
  tela.getContext('2d').drawImage(rascunho, 0, 0);
  return tela;
}

const paraBlob = (tela, tipo, qualidade) => new Promise((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível gerar a imagem do recibo.'))), tipo, qualidade));

// PDF de uma página A4 com a imagem do recibo no alto. Montado à mão: não depende de biblioteca.
export async function montarPdf(tela) {
  const jpeg = new Uint8Array(await (await paraBlob(tela, 'image/jpeg', 0.92)).arrayBuffer());
  const A4 = [595.28, 841.89];
  const borda = 36;
  let larg = A4[0] - 2 * borda;
  let alt = larg * (tela.height / tela.width);
  if (alt > A4[1] - 2 * borda) { alt = A4[1] - 2 * borda; larg = alt * (tela.width / tela.height); }
  const x = (A4[0] - larg) / 2;
  const yPdf = A4[1] - borda - alt;
  const desenho = `q ${larg.toFixed(2)} 0 0 ${alt.toFixed(2)} ${x.toFixed(2)} ${yPdf.toFixed(2)} cm /Im0 Do Q`;
  const cod = new TextEncoder();
  const pedacos = [];
  const posicoes = [];
  let tamanho = 0;
  const por = (dado) => { const b = typeof dado === 'string' ? cod.encode(dado) : dado; pedacos.push(b); tamanho += b.length; };
  const objeto = (n, corpo) => { posicoes[n] = tamanho; por(`${n} 0 obj\n${corpo}\nendobj\n`); };
  por('%PDF-1.4\n');
  por(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // marca de arquivo binário
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objeto(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objeto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  posicoes[4] = tamanho;
  por(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${tela.width} /Height ${tela.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  por(jpeg);
  por('\nendstream\nendobj\n');
  objeto(5, `<< /Length ${desenho.length} >>\nstream\n${desenho}\nendstream`);
  const inicioDaTabela = tamanho;
  por('xref\n0 6\n0000000000 65535 f \n');
  for (let n = 1; n <= 5; n++) por(String(posicoes[n]).padStart(10, '0') + ' 00000 n \n');
  por(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicioDaTabela}\n%%EOF\n`);
  return new Blob(pedacos, { type: 'application/pdf' });
}

// ---------- A janela do recibo
ctx.abrirRecibo = function (lancamentoId) {
  let avisouOFundo = false;
  const folha = abrirFolha('Recibo', async (corpo, f) => {
    const r = await api('POST', `/api/lancamentos/${encodeURIComponent(lancamentoId)}/recibo`, {});
    f.titulo('Recibo nº ' + r.numero);
    // a janela do lançamento (por baixo) passa a mostrar que o recibo existe
    if (!avisouOFundo) { avisouOFundo = true; ctx.atualizar(); }

    const tela = desenhar(r);
    let png = null;
    paraBlob(tela, 'image/png').then((b) => { png = b; }).catch(() => {});

    const faltaConfigurar = !r.emitente.registro && !r.emitente.documento && !r.emitente.cidade;
    const novoReferente = el('input', { class: 'campo', type: 'text', maxlength: '240', value: r.referente });
    const mudar = async (texto) => { await api('POST', `/api/lancamentos/${encodeURIComponent(lancamentoId)}/recibo`, { referente: texto }); await f.remontar(); avisar('Texto do recibo atualizado.', 'ok'); };

    juntar(corpo,
      faltaConfigurar ? el('div', { class: 'aviso aviso-info' }, icone('recibo'),
        el('span', {}, 'Quem assina, o registro (OAB), o CPF/CNPJ e a cidade vêm dos Ajustes, no bloco "Recibo". Preenchendo lá uma vez, todos os recibos saem completos. ',
          el('button', { class: 'link', type: 'button', onclick: () => { fecharFolhas(); location.hash = '#ajustes'; } }, 'Abrir os Ajustes'))) : null,
      papel(r),
      el('details', { class: 'historico' }, el('summary', { text: 'Mudar o "referente a" deste recibo' }),
        campo('Referente a', novoReferente, 'Vale só para este recibo. O texto padrão fica nos Ajustes.'),
        el('div', { class: 'linha-botoes' },
          botao('Aplicar', async () => mudar(novoReferente.value), 'botao-primario'),
          r.referente_editado ? botao('Voltar ao texto padrão', async () => mudar(''), '') : null)));

    const comIcone = (b, nome) => { b.prepend(icone(nome)); return b; };
    const entregar = async (extensao, gerar) => {
      try {
        await salvarArquivo(nomeDoArquivo(r, extensao), await gerar());
        avisar('Recibo entregue ao seu aparelho.', 'ok');
      } catch (e) {
        if (e && e.code === 'declined') { avisar('Você cancelou o download. Nada foi salvo.', 'info'); return; }
        throw new Error('Não foi possível baixar o recibo aqui. Use "Copiar texto" ou "Copiar imagem".');
      }
    };
    juntar(f.rodape, el('div', { class: 'linha-botoes recibo-acoes' },
      comIcone(botao('Copiar texto', async () => {
        try { await navigator.clipboard.writeText(r.texto); avisar('Texto do recibo copiado. É só colar na conversa.', 'ok'); }
        catch (_) { mostrarParaCopiar(r.texto); }
      }, 'botao-primario'), 'copiar'),
      typeof ClipboardItem === 'function' ? comIcone(botao('Copiar imagem', async () => {
        try {
          if (!png) throw new Error('imagem ainda não está pronta');
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
          avisar('Imagem do recibo copiada. É só colar no WhatsApp.', 'ok');
        } catch (_) { throw new Error('Este navegador não deixou copiar a imagem. Use "Baixar imagem" ou "Copiar texto".'); }
      }, ''), 'imagem') : null,
      consegue('salvar') ? comIcone(botao('Baixar PDF', async () => entregar('pdf', () => montarPdf(tela)), ''), 'baixar') : null,
      consegue('salvar') ? comIcone(botao('Baixar imagem', async () => entregar('png', async () => png || paraBlob(tela, 'image/png')), ''), 'baixar') : null,
      consegue('imprimir') ? comIcone(botao('Imprimir', async () => { window.print(); }, ''), 'imprimir') : null));
  }, { larga: true, chave: 'recibo:' + lancamentoId, classe: 'folha-recibo' });
  return folha;
};

// Quando o navegador não deixa copiar sozinho: mostra o texto já selecionado para a pessoa copiar.
function mostrarParaCopiar(texto) {
  abrirFolha('Copie o texto do recibo', async (corpo) => {
    const area = el('textarea', { class: 'campo', rows: '14', readonly: true });
    area.value = texto;
    juntar(corpo, el('p', { class: 'explica', text: 'Este navegador não deixou copiar sozinho. O texto já está selecionado: copie com Ctrl+C (ou segure o dedo e escolha Copiar).' }), area);
    setTimeout(() => { area.focus(); area.select(); }, 60);
  });
}
