// PAINEL — PROCESSO B (CLIENTES): lista, ficha, saldo, contador e alerta.
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, reais, dataBR, contadorDesde, instanteBR, avisar, abrirFolha, perguntar, campo, botao, vazio, valorParaCampo, juntar } from './ui.js';
import { cartaoLancamento } from './tela-lancamentos.js';

// Uma linha da lista de clientes: nome, contador desde o último pagamento, saldo e alerta.
export function linhaCliente(c) {
  const s = c.saldo;
  const pct = s.combinado_centavos ? Math.min(100, Math.round((s.pago_centavos / s.combinado_centavos) * 100)) : 0;
  const atraso = c.vencimento && c.vencimento.em_atraso;
  return el('button', { class: 'linha-cliente' + (c.alerta || atraso ? ' em-alerta' : ''), type: 'button', onclick: () => ctx.abrirCliente(c.id) },
    el('span', { class: 'cliente-nome' }, c.nome,
      c.alerta ? el('span', { class: 'marca marca-grave' }, icone('alerta'), `${c.contador.dias} dias sem pagar`) : null,
      atraso ? el('span', { class: 'marca marca-atencao' }, icone('alerta'), `vencimento atrasado há ${c.vencimento.dias_de_atraso} d`) : null),
    el('span', { class: 'cliente-contador' }, icone('relogio'),
      el('span', { text: c.contador.sem_pagamento ? 'sem pagamento há ' : 'último pagamento há ' }),
      el('strong', { 'data-desde': c.contador.desde, text: contadorDesde(c.contador.desde) })),
    el('span', { class: 'cliente-saldo' },
      s.quitado ? el('strong', { class: 'quitado', text: 'Quitado' }) : el('strong', { text: reais(s.em_aberto_centavos) + ' em aberto' }),
      el('small', { text: `${reais(s.pago_centavos)} de ${reais(s.combinado_centavos)}` })),
    el('span', { class: 'barra', role: 'img', 'aria-label': `${pct}% pago` }, el('span', { class: 'barra-cheia', style: `width:${pct}%` })));
}

export async function telaClientes(area) {
  let arquivados = false;
  const lista = el('div', { class: 'lista-clientes' });
  const alternar = el('button', { class: 'link', type: 'button' });
  async function carregar() {
    const dados = await api('GET', '/api/clientes' + (arquivados ? '?arquivados=1' : ''));
    alternar.textContent = arquivados ? 'Ver clientes ativos' : 'Ver arquivados';
    lista.replaceChildren(...(dados.length ? dados.map(linhaCliente) : [vazio(arquivados ? 'Nenhum cliente arquivado.' : 'Nenhum cliente cadastrado. Comece pelo botão "Novo cliente".')]));
  }
  alternar.addEventListener('click', () => { arquivados = !arquivados; carregar(); });
  juntar(area,
    el('div', { class: 'cabeca-tela' }, el('h1', { text: 'Clientes' }),
      el('button', { class: 'botao botao-primario', type: 'button', onclick: () => ctx.novoCliente() }, icone('mais'), 'Novo cliente')),
    el('p', { class: 'explica', text: 'Quem deve e está há mais tempo sem pagar aparece primeiro.' }),
    lista, alternar);
  await carregar();
}

function formulario(c, aoSalvar) {
  const v = (x) => (x === null || x === undefined ? '' : x);
  const nome = el('input', { class: 'campo', type: 'text', maxlength: '120', value: v(c.nome), required: true });
  const combinado = el('input', { class: 'campo', type: 'text', inputmode: 'decimal', placeholder: '0,00', value: valorParaCampo(c.valor_combinado_centavos) });
  const parcela = el('input', { class: 'campo', type: 'text', inputmode: 'decimal', placeholder: 'Opcional', value: valorParaCampo(c.parcela_centavos) });
  const dia = el('input', { class: 'campo', type: 'number', min: '1', max: '31', placeholder: 'Opcional', value: v(c.dia_vencimento) });
  const alerta = el('input', { class: 'campo', type: 'number', min: '1', max: '3650', placeholder: 'Usar o padrão', value: v(c.alerta_dias) });
  const doc = el('input', { class: 'campo', type: 'text', maxlength: '20', placeholder: 'Opcional', value: v(c.documento) });
  const tel = el('input', { class: 'campo', type: 'tel', maxlength: '20', placeholder: 'Opcional', value: v(c.telefone) });
  const assunto = el('input', { class: 'campo', type: 'text', maxlength: '120', placeholder: 'Ex.: aposentadoria', value: v(c.assunto) });
  const obs = el('textarea', { class: 'campo', maxlength: '500', rows: '2' });
  obs.value = v(c.observacao);
  return [
    campo('Nome do cliente', nome),
    el('div', { class: 'par' }, campo('Valor combinado (R$)', combinado, 'Total dos honorários.'), campo('Parcela (R$)', parcela)),
    el('div', { class: 'par' }, campo('Dia do vencimento', dia, 'De 1 a 31. Deixe vazio se não houver.'), campo('Alerta após (dias)', alerta, 'Dias sem pagar para avisar.')),
    el('div', { class: 'par' }, campo('CPF ou CNPJ', doc, 'O CPF é guardado só em parte.'), campo('Telefone', tel)),
    campo('Assunto', assunto), campo('Observação', obs),
    el('div', { class: 'linha-botoes' }, botao('Salvar', async () => {
      await aoSalvar({ nome: nome.value, valor_combinado: combinado.value, parcela: parcela.value, dia_vencimento: dia.value, alerta_dias: alerta.value,
        ...(doc.value !== v(c.documento) ? { documento: doc.value } : {}), telefone: tel.value, assunto: assunto.value, observacao: obs.value });
    }, 'botao-primario')),
  ];
}

ctx.novoCliente = function (depois) {
  abrirFolha('Novo cliente', async (corpo, folha) => {
    juntar(corpo, ...formulario({}, async (campos) => {
      await api('POST', '/api/clientes', campos);
      avisar('Cliente cadastrado.', 'ok');
      folha.fechar();
      ctx.atualizar();
      if (typeof depois === 'function') depois();
    }));
  });
};

ctx.abrirCliente = function (id) {
  const folha = abrirFolha('Cliente', async (corpo) => {
    const { cliente: c, lancamentos } = await api('GET', '/api/clientes/' + encodeURIComponent(id));
    folha.titulo(c.nome);
    const s = c.saldo;
    const atraso = c.vencimento && c.vencimento.em_atraso;
    juntar(corpo,
      c.alerta ? el('div', { class: 'aviso aviso-grave' }, icone('alerta'), el('span', { text: `Há ${c.contador.dias} dias sem pagamento confirmado (o alerta é a partir de ${c.limite_dias} dias).` })) : null,
      atraso ? el('div', { class: 'aviso aviso-atencao' }, icone('alerta'), el('span', { text: `Vencimento de ${dataBR(c.vencimento.ultimo)} sem pagamento — ${c.vencimento.dias_de_atraso} dia(s) de atraso.` })) : null,
      el('div', { class: 'contador-grande' }, icone('relogio'),
        el('span', { text: c.contador.sem_pagamento ? 'Sem pagamento desde o cadastro, há' : 'Último pagamento confirmado há' }),
        el('strong', { 'data-desde': c.contador.desde, text: contadorDesde(c.contador.desde) }),
        c.ultimo_pagamento_em ? el('small', { text: 'em ' + instanteBR(c.ultimo_pagamento_em) }) : null),
      el('div', { class: 'ladrilhos' },
        el('div', { class: 'ladrilho' }, el('span', { class: 'ladrilho-rotulo', text: 'Combinado' }), el('strong', { class: 'ladrilho-valor', text: reais(s.combinado_centavos) })),
        el('div', { class: 'ladrilho ladrilho-verde' }, el('span', { class: 'ladrilho-rotulo', text: 'Pago (confirmado)' }), el('strong', { class: 'ladrilho-valor', text: reais(s.pago_centavos) }), el('small', { text: `${c.qtd_pagamentos} pagamento${c.qtd_pagamentos === 1 ? '' : 's'}` })),
        el('div', { class: 'ladrilho ladrilho-forte' }, el('span', { class: 'ladrilho-rotulo', text: s.quitado ? 'Situação' : 'Em aberto' }), el('strong', { class: 'ladrilho-valor', text: s.quitado ? 'Quitado' : reais(s.em_aberto_centavos) }),
          s.a_confirmar_centavos ? el('small', { text: reais(s.a_confirmar_centavos) + ' a confirmar' }) : null)),
      el('div', { class: 'linha-botoes' },
        el('button', { class: 'botao botao-primario', type: 'button', onclick: () => ctx.lancarAMao(c.id) }, icone('mais'), 'Lançar pagamento')),
      el('h3', { text: 'Pagamentos' }),
      lancamentos.length ? el('div', { class: 'lista-cartoes' }, lancamentos.map((l) => cartaoLancamento({ ...l, cliente_nome: c.nome }))) : vazio('Nenhum pagamento lançado para este cliente.'));

    if (c.pagadores && c.pagadores.length) {
      juntar(corpo, el('h3', { text: 'Quem costuma pagar por este cliente' }),
        el('ul', { class: 'lista-simples' }, c.pagadores.map((p, i) => el('li', {},
          el('span', { text: [p.nome, p.documento].filter(Boolean).join(' · ') }),
          el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Remover', onclick: async () => {
            await api('PATCH', '/api/clientes/' + c.id, { pagadores: c.pagadores.filter((_, j) => j !== i) });
            await folha.remontar();
          } }, icone('lixo'))))));
    }

    const editar = el('details', { class: 'historico' }, el('summary', { text: 'Editar a ficha' }));
    juntar(editar, ...formulario(c, async (campos) => {
      await api('PATCH', '/api/clientes/' + c.id, campos);
      avisar('Ficha atualizada.', 'ok');
      ctx.atualizar();
      await folha.remontar();
    }),
    botao(c.arquivado ? 'Reativar cliente' : 'Arquivar cliente', async () => {
      if (!c.arquivado) {
        const ok = await perguntar({ titulo: 'Arquivar este cliente?', texto: 'Ele sai das listas e dos alertas. Os pagamentos continuam guardados e você pode reativar depois.', sim: 'Arquivar' });
        if (!ok) return;
      }
      await api('PATCH', '/api/clientes/' + c.id, { arquivado: !c.arquivado });
      avisar(c.arquivado ? 'Cliente reativado.' : 'Cliente arquivado.', 'ok');
      folha.fechar();
      ctx.atualizar();
    }, ''));
    juntar(corpo, editar);
  }, { larga: true });
};
