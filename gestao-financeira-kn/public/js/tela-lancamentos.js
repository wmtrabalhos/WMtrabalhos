// PAINEL — PROCESSO A (RECEBIMENTO): lista de lançamentos, envio de comprovante,
// lançamento à mão e a janela de decisão (confirmar / negar).
//
// As cores seguem a regra combinada:
//   AMARELO  a confirmar  — entrou e espera a decisão da dona
//   VERDE    confirmado   — ela clicou em "Confirmar pagamento"
//   VERMELHO negado       — ela clicou em "Negar" (continua visível)
//   Abrir e fechar sem escolher não muda nada: continua amarelo.

import { api, arquivo } from './api.js';
import { ctx } from './contexto.js';
import { el, limpar, icone, reais, dataBR, instanteBR, selo, avisar, mostrarErro, abrirFolha, perguntar, campo, botao, vazio, valorParaCampo, hojeLocal, horaLocal, nomeDoMes, mesVizinho, TIPOS, ORIGENS, juntar } from './ui.js';

// ---------- Cartão de um lançamento (usado no painel, na lista e na ficha do cliente)
export function cartaoLancamento(l) {
  const graves = l.avisos.filter((a) => a.nivel === 'grave').length;
  const atencao = l.avisos.filter((a) => a.nivel === 'atencao').length;
  const quem = l.pagador && l.pagador.nome ? l.pagador.nome
    : l.tipo === 'dinheiro' ? 'Pagamento em dinheiro'
      : l.origem === 'manual' ? 'Lançado à mão' : 'Pagador não identificado';
  const recibo = l.recibo && !l.recibo.anulado_em && l.estado === 'verde' ? l.recibo.numero : null;
  return el('button', { class: 'cartao-lancamento estado-' + l.estado, type: 'button', onclick: () => ctx.abrirLancamento(l.id) },
    el('span', { class: 'cartao-topo' },
      el('strong', { class: 'valor', text: l.valor_centavos ? reais(l.valor_centavos) : 'Valor não lido' }),
      selo(l.estado)),
    el('span', { class: 'cartao-quem', text: quem }),
    el('span', { class: 'cartao-cliente' + (l.cliente_nome ? '' : ' falta') , text: l.cliente_nome ? 'Cliente: ' + l.cliente_nome : 'Cliente ainda não escolhido' }),
    el('span', { class: 'cartao-rodape' },
      el('span', { text: `${dataBR(l.data_local)}${l.hora_local ? ' · ' + l.hora_local.slice(0, 5) : ''} · ${TIPOS[l.tipo] || l.tipo}` }),
      recibo ? el('span', { class: 'marca marca-recibo' }, icone('recibo'), 'recibo ' + recibo) : null,
      graves ? el('span', { class: 'marca marca-grave' }, icone('alerta'), `${graves} aviso${graves > 1 ? 's' : ''} grave${graves > 1 ? 's' : ''}`) : null,
      !graves && atencao ? el('span', { class: 'marca marca-atencao' }, icone('alerta'), `${atencao} aviso${atencao > 1 ? 's' : ''}`) : null));
}

// ---------- Tela "Lançamentos"
let filtro = 'todos';
export async function telaLancamentos(area) {
  const lista = el('div', { class: 'lista-cartoes' });
  const filtros = el('div', { class: 'filtros', role: 'tablist' });
  const opcoes = [['todos', 'Todos'], ['amarelo', 'A confirmar'], ['verde', 'Confirmados'], ['vermelho', 'Negados']];

  async function carregar() {
    limpar(filtros);
    for (const [valor, rotulo] of opcoes) {
      juntar(filtros, el('button', { class: 'filtro' + (filtro === valor ? ' ativo' : ''), type: 'button', role: 'tab', 'aria-selected': filtro === valor ? 'true' : 'false', onclick: () => { filtro = valor; carregar().catch(mostrarErro); } }, rotulo));
    }
    // O que está amarelo nunca fica escondido: aparece em "Todos" e em "A confirmar", seja de que mês for.
    let dados;
    if (filtro === 'amarelo') dados = await api('GET', '/api/lancamentos?estado=amarelo');
    else if (filtro === 'todos') {
      const [amarelos, doMes] = await Promise.all([api('GET', '/api/lancamentos?estado=amarelo'), api('GET', '/api/lancamentos?mes=' + ctx.mes)]);
      dados = [...amarelos, ...doMes.filter((l) => l.estado !== 'amarelo')];
    } else dados = await api('GET', `/api/lancamentos?mes=${ctx.mes}&estado=${filtro}`);
    limpar(lista);
    if (!dados.length) juntar(lista, vazio(filtro === 'amarelo' ? 'Nada esperando confirmação.' : 'Nenhum lançamento neste mês.'));
    for (const l of dados) juntar(lista, cartaoLancamento(l));
  }

  juntar(area,
    el('div', { class: 'cabeca-tela' },
      el('h1', { text: 'Lançamentos' }),
      el('div', { class: 'linha-botoes' },
        el('button', { class: 'botao botao-primario', type: 'button', onclick: () => ctx.enviarComprovantes() }, icone('enviar'), 'Enviar comprovante'),
        el('button', { class: 'botao', type: 'button', onclick: () => ctx.lancarAMao() }, icone('mais'), 'Lançar à mão'))),
    seletorDeMes(() => carregar().catch(mostrarErro)),
    filtros, lista);
  await carregar();
}

// O painel abre a lista já filtrada (ex.: clicar em "Entradas confirmadas" mostra os verdes do mês).
ctx.filtrarLancamentos = function (valor) {
  filtro = valor;
  if (location.hash === '#lancamentos') ctx.atualizar(); else location.hash = '#lancamentos';
};

export function seletorDeMes(aoMudar) {
  const rotulo = el('strong', { class: 'mes-rotulo', text: nomeDoMes(ctx.mes) });
  const mudar = (passo) => { ctx.mes = mesVizinho(ctx.mes, passo); rotulo.textContent = nomeDoMes(ctx.mes); aoMudar(); };
  return el('div', { class: 'seletor-mes' },
    el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Mês anterior', onclick: () => mudar(-1) }, icone('esquerda')),
    rotulo,
    el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Próximo mês', onclick: () => mudar(1) }, icone('direita')));
}

// ---------- Envio de comprovantes (foto ou PDF)
// Fotos grandes de celular são reduzidas antes do envio: sobem mais rápido e continuam legíveis.
async function reduzirImagem(file) {
  if (!file.type.startsWith('image/') || file.size < 1.5 * 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(bitmap.width * escala);
    tela.height = Math.round(bitmap.height * escala);
    tela.getContext('2d').drawImage(bitmap, 0, 0, tela.width, tela.height);
    const blob = await new Promise((ok) => tela.toBlob(ok, 'image/jpeg', 0.86));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (_) { return file; }
}

ctx.enviarComprovantes = function () {
  const entrada = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,application/pdf', multiple: true, hidden: true });
  entrada.addEventListener('change', async () => {
    const arquivos = [...entrada.files];
    entrada.remove();
    if (!arquivos.length) return;
    let ultimo = null, novos = 0, repetidos = 0;
    for (let i = 0; i < arquivos.length; i++) {
      const nota = avisar(`Lendo comprovante ${i + 1} de ${arquivos.length}…`, 'info', 120000);
      try {
        const f = new FormData();
        f.append('arquivo', await reduzirImagem(arquivos[i]), arquivos[i].name);
        const r = await api('POST', '/api/lancamentos/arquivo', f);
        ultimo = r.lancamento;
        if (r.duplicado) repetidos++; else novos++;
      } catch (e) { mostrarErro(e); } finally { nota.remove(); }
    }
    if (novos) avisar(novos === 1 ? 'Comprovante lido. Ele entrou como "a confirmar".' : `${novos} comprovantes lidos. Entraram como "a confirmar".`, 'ok');
    if (repetidos) avisar(repetidos === 1 ? 'Esse comprovante já tinha sido lançado. Nada foi duplicado.' : `${repetidos} comprovantes já tinham sido lançados. Nada foi duplicado.`, 'info', 7000);
    ctx.atualizar();
    if (arquivos.length === 1 && ultimo) ctx.abrirLancamento(ultimo.id);
  });
  juntar(document.body, entrada);
  entrada.click();
};

async function seletorDeCliente(escolhido) {
  const clientes = (await api('GET', '/api/clientes')).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const sel = el('select', { class: 'campo' }, el('option', { value: '', text: 'Escolha o cliente…' }),
    clientes.map((c) => el('option', { value: c.id, text: c.nome, selected: c.id === escolhido })));
  return sel;
}

// ---------- Lançamento à mão (dinheiro ou pagamento sem comprovante)
ctx.lancarAMao = function (clienteId) {
  abrirFolha('Lançar pagamento à mão', async (corpo, folha) => {
    const cliente = await seletorDeCliente(clienteId);
    const valor = el('input', { class: 'campo', type: 'text', inputmode: 'decimal', placeholder: '0,00' });
    const data = el('input', { class: 'campo', type: 'date', value: hojeLocal(), max: hojeLocal() });
    // A hora já vem com o horário de agora: assim o cronômetro do cliente começa do zero.
    // Mudando a data para outro dia, a hora é apagada (pode ser digitada, se souber).
    const hora = el('input', { class: 'campo', type: 'time', value: horaLocal() });
    data.addEventListener('change', () => { hora.value = data.value === hojeLocal() ? horaLocal() : ''; });
    const tipo = el('select', { class: 'campo' }, ['dinheiro', 'pix', 'ted', 'deposito', 'boleto', 'cartao', 'outro'].map((t) => el('option', { value: t, text: TIPOS[t] })));
    const obs = el('input', { class: 'campo', type: 'text', maxlength: '300', placeholder: 'Opcional. Ex.: parcela 1 de 3' });
    const ja = el('input', { type: 'checkbox', checked: true });
    juntar(corpo,
      el('p', { class: 'explica', text: 'Use para pagamento em dinheiro ou quando não houver comprovante.' }),
      campo('Cliente', cliente), campo('Valor (R$)', valor),
      el('div', { class: 'par' }, campo('Data do pagamento', data), campo('Hora', hora, 'Pode ficar em branco. Sem hora, o tempo sem pagar é contado em dias.')),
      campo('Forma', tipo), campo('Observação', obs, 'Aparece no recibo.'),
      el('label', { class: 'marcar' }, ja, 'Eu mesma conferi: já entra como confirmado (verde)'),
      el('div', { class: 'linha-botoes' },
        botao('Lançar', async () => {
          const r = await api('POST', '/api/lancamentos/manual', { valor: valor.value, data: data.value, hora: hora.value || null, tipo: tipo.value, observacao: obs.value, cliente_id: cliente.value || null, ja_confirmado: ja.checked && !!cliente.value });
          folha.fechar(true);
          await ctx.atualizar();
          avisar(r.lancamento.estado === 'verde' ? 'Pagamento lançado e confirmado.' : 'Pagamento lançado. Ficou "a confirmar".', 'ok');
        }, 'botao-primario')));
  });
};

// ---------- Janela do lançamento: é aqui que a dona decide
ctx.abrirLancamento = function (id) {
  const folha = abrirFolha('Lançamento', async (corpo, f) => {
    const { lancamento: l, arquivos, historico } = await api('GET', '/api/lancamentos/' + encodeURIComponent(id));
    f.titulo(l.valor_centavos ? reais(l.valor_centavos) : 'Lançamento');
    // Qualquer decisão atualiza a tela de fundo e TODAS as janelas abertas (inclusive a ficha do cliente por baixo).
    const refazer = async (msg) => { await ctx.atualizar(); if (msg) avisar(msg, 'ok'); };

    juntar(corpo, el('div', { class: 'faixa-estado faixa-' + l.estado }, selo(l.estado),
      l.decisao ? el('span', { text: `por ${l.decisao.por || '—'} em ${instanteBR(l.decisao.em)}${l.decisao.motivo ? ' · motivo: ' + l.decisao.motivo : ''}` })
        : el('span', { text: 'Confira o comprovante e escolha: confirmar ou negar.' })));
    const reciboValido = l.recibo && !l.recibo.anulado_em && l.estado === 'verde';
    if (reciboValido) juntar(corpo, el('p', { class: 'linha-recibo' }, icone('recibo'), el('span', { text: `Recibo nº ${l.recibo.numero} emitido em ${instanteBR(l.recibo.emitido_em)}.` })));
    else if (l.recibo && l.recibo.anulado_em) juntar(corpo, el('p', { class: 'linha-recibo anulado' }, icone('recibo'), el('span', { text: `O recibo nº ${l.recibo.numero} foi anulado quando este pagamento foi reaberto. Confirmando de novo, ele pode ser emitido outra vez com o mesmo número.` })));

    // avisos da conferência (etapa A4)
    if (l.avisos.length) {
      juntar(corpo, el('ul', { class: 'avisos' }, l.avisos.map((a) => el('li', { class: 'aviso aviso-' + a.nivel }, icone('alerta'), el('span', { text: a.texto })))));
    }

    // ----- de quem é (amarelo) ou para quem foi (verde/vermelho)
    let cliente = null;
    if (l.estado === 'amarelo') {
      cliente = await seletorDeCliente(l.cliente_id);
      juntar(corpo, el('div', { class: 'decisao' },
        campo('De qual cliente é este pagamento?', cliente, l.cliente_id && l.vinculo !== 'manual' ? 'Sugestão automática — confira.' : null),
        el('button', { class: 'link', type: 'button', onclick: () => ctx.novoCliente() }, 'Cadastrar cliente novo')));
    } else if (l.cliente_nome) {
      juntar(corpo, el('p', {}, 'Cliente: ', el('button', { class: 'link', type: 'button', onclick: () => ctx.abrirCliente(l.cliente_id) }, l.cliente_nome)));
    }

    const colunas = el('div', { class: 'duas-colunas' });
    juntar(corpo, colunas);

    // comprovante
    const quadro = el('div', { class: 'comprovante' });
    juntar(colunas, quadro);
    if (!arquivos.length) juntar(quadro, el('p', { class: 'vazio', text: l.origem === 'manual' ? 'Lançado à mão, sem comprovante.' : 'Nota de texto, sem arquivo.' }));
    for (const arq of arquivos) {
      arquivo(arq.id).then(({ url }) => {
        if (arq.tipo === 'application/pdf') {
          juntar(quadro, el('a', { class: 'botao', href: url, target: '_blank', rel: 'noopener' }, 'Abrir o comprovante (PDF)'));
        } else {
          juntar(quadro, el('a', { href: url, target: '_blank', rel: 'noopener', title: 'Abrir em tamanho real' },
            el('img', { src: url, alt: 'Comprovante enviado', loading: 'lazy' })));
        }
      }).catch(() => juntar(quadro, el('p', { class: 'vazio', text: 'Não foi possível abrir o comprovante.' })));
    }

    // dados lidos
    const linha = (rotulo, valor) => (valor ? el('div', { class: 'dado' }, el('dt', { text: rotulo }), el('dd', { text: valor })) : null);
    const pessoa = (p) => (p ? [p.nome, p.documento, p.instituicao].filter(Boolean).join(' · ') : null);
    juntar(colunas, el('div', { class: 'coluna-dados' },
      el('dl', { class: 'dados' },
        linha('Valor', l.valor_centavos ? reais(l.valor_centavos) : 'não lido'),
        linha('Pago em', `${dataBR(l.data_local)}${l.hora_local ? ' às ' + l.hora_local.slice(0, 5) : ''}`),
        linha('Forma', (TIPOS[l.tipo] || l.tipo) + (l.situacao === 'agendado' ? ' — AGENDADO' : '')),
        linha('Quem pagou', pessoa(l.pagador)),
        linha('Quem recebeu', pessoa(l.recebedor)),
        linha('Banco de origem (pelo código)', l.banco_pelo_codigo),
        linha('Código da transação', l.id_transacao),
        linha('Descrição', l.observacao),
        linha('Legenda', l.legenda && l.legenda !== l.observacao ? l.legenda : null),
        linha('Como chegou', (ORIGENS[l.origem] || l.origem) + (l.remetente ? ` (${l.remetente})` : '')),
        linha('Recebido em', instanteBR(l.criado_em))),
      l.estado === 'amarelo' ? el('div', { class: 'linha-botoes' },
        botao('Corrigir dados', async () => corrigir(l, cliente.value), ''),
        arquivos.length ? botao('Ler de novo', async () => { await api('POST', `/api/lancamentos/${l.id}/reler`); await refazer('Comprovante lido de novo.'); }, '') : null) : null));

    // histórico: quem fez o quê
    const NOMES = { entrou_a_confirmar: 'Entrou a confirmar', confirmou: 'Confirmou', negou: 'Negou', reabriu: 'Reabriu', corrigiu: 'Corrigiu os dados', releu: 'Leu de novo', comprovante_repetido: 'Comprovante repetido recebido', emitiu_recibo: 'Emitiu o recibo', alterou_recibo: 'Alterou o texto do recibo' };
    juntar(corpo, el('details', { class: 'historico' }, el('summary', { text: 'Histórico' }),
      el('ul', {}, historico.map((h) => el('li', {}, el('strong', { text: NOMES[h.acao] || h.acao }), ` — ${h.quem}, ${instanteBR(h.criado_em)}`)))));

    // ----- a decisão fica no rodapé da janela, sempre à mão
    if (l.estado === 'amarelo') {
      juntar(f.rodape,
        el('div', { class: 'linha-botoes botoes-decisao' },
          botao('Confirmar pagamento', async () => {
            const graves = l.avisos.filter((a) => a.nivel === 'grave');
            if (graves.length) {
              const ok = await perguntar({ titulo: 'Há aviso grave neste lançamento', texto: graves.map((a) => a.texto).join(' ') + ' Confirmar mesmo assim?', sim: 'Confirmar mesmo assim' });
              if (!ok) return;
            }
            await api('POST', `/api/lancamentos/${l.id}/confirmar`, { cliente_id: cliente.value || null });
            await refazer('Pagamento confirmado.');
          }, 'botao-verde'),
          botao('Negar', async () => {
            const motivo = await perguntar({ titulo: 'Negar este pagamento?', texto: 'Ele fica em vermelho, continua na lista e não conta em nada.', sim: 'Negar', perigo: true, campo: 'Motivo (opcional)' });
            if (motivo === null) return;
            await api('POST', `/api/lancamentos/${l.id}/negar`, { motivo });
            await refazer('Pagamento negado.');
          }, 'botao-vermelho')),
        el('p', { class: 'explica', text: 'Se você fechar sem escolher, ele continua amarelo.' }));
    } else {
      juntar(f.rodape, el('div', { class: 'linha-botoes botoes-decisao' },
        l.estado === 'verde' ? el('button', { class: 'botao botao-primario', type: 'button', onclick: () => ctx.abrirRecibo(l.id) }, icone('recibo'), reciboValido ? 'Ver recibo nº ' + l.recibo.numero : 'Emitir recibo') : null,
        botao('Reabrir (volta para amarelo)', async () => {
          if (reciboValido) {
            const ok = await perguntar({ titulo: 'Reabrir anula o recibo', texto: `Este pagamento tem o recibo nº ${l.recibo.numero}. Reabrindo, o pagamento volta para amarelo, sai do saldo do cliente e o recibo deixa de valer.`, sim: 'Reabrir e anular o recibo', perigo: true });
            if (!ok) return;
          }
          await api('POST', `/api/lancamentos/${l.id}/reabrir`);
          await refazer('Lançamento reaberto. Voltou para amarelo e saiu do saldo do cliente.');
        }, '')));
    }
  }, { larga: true, chave: 'lancamento:' + id, viva: true });
  return folha;
};

function corrigir(l, clienteAtual) {
  abrirFolha('Corrigir dados', async (corpo, folha) => {
    const valor = el('input', { class: 'campo', type: 'text', inputmode: 'decimal', value: valorParaCampo(l.valor_centavos) });
    const data = el('input', { class: 'campo', type: 'date', value: l.data_local || '' });
    const hora = el('input', { class: 'campo', type: 'time', value: l.hora_local ? l.hora_local.slice(0, 5) : '' });
    const tipo = el('select', { class: 'campo' }, Object.keys(TIPOS).map((t) => el('option', { value: t, text: TIPOS[t], selected: t === l.tipo })));
    const obs = el('input', { class: 'campo', type: 'text', maxlength: '300', value: l.observacao || '' });
    juntar(corpo,
      el('p', { class: 'explica', text: 'Use quando a leitura errou ou deixou algo em branco. A correção fica no histórico.' }),
      campo('Valor (R$)', valor), campo('Data do pagamento', data), campo('Hora (se souber)', hora), campo('Forma', tipo), campo('Descrição', obs),
      el('div', { class: 'linha-botoes' }, botao('Salvar correção', async () => {
        const campos = { tipo: tipo.value, observacao: obs.value, hora: hora.value || null };
        if (valor.value.trim()) campos.valor = valor.value;
        if (data.value) campos.data = data.value;
        if (clienteAtual) campos.cliente_id = clienteAtual;
        await api('PATCH', '/api/lancamentos/' + l.id, campos);
        folha.fechar(true);
        await ctx.atualizar();
        avisar('Dados corrigidos.', 'ok');
      }, 'botao-primario')));
  });
}
