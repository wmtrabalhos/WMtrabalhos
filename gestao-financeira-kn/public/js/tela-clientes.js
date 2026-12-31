// PAINEL — PROCESSO B (CLIENTES): lista, ficha, saldo, contador e alerta.
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, reais, dataBR, cronometro, valorAnimado, instanteBR, avisar, abrirFolha, perguntar, campo, botao, vazio, valorParaCampo, juntar } from './ui.js';
import { cartaoLancamento } from './tela-lancamentos.js';

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Uma linha da lista de clientes: nome, cronômetro desde o último pagamento, saldo e avisos.
export function linhaCliente(c) {
  const s = c.saldo;
  const pct = s.combinado_centavos ? Math.min(100, Math.round((s.pago_centavos / s.combinado_centavos) * 100)) : 0;
  const v = c.vencimento;
  const atraso = v && v.em_atraso;
  return el('button', { class: 'linha-cliente' + (c.alerta || atraso ? ' em-alerta' : ''), type: 'button', onclick: () => ctx.abrirCliente(c.id) },
    el('span', { class: 'cliente-nome' }, c.nome,
      c.alerta ? el('span', { class: 'marca marca-grave' }, icone('alerta'), `${plural(c.contador.dias, 'dia', 'dias')} sem pagar`) : null,
      atraso ? el('span', { class: 'marca marca-atencao' }, icone('alerta'), `vencimento atrasado há ${plural(v.dias_de_atraso, 'dia', 'dias')}`) : null,
      v && v.vence_hoje ? el('span', { class: 'marca marca-hoje' }, icone('calendario'), 'vence hoje') : null),
    el('span', { class: 'cliente-contador' },
      el('span', { class: 'pulso' + (c.contador.so_data ? ' parado' : ''), 'aria-hidden': 'true' }),
      el('span', { text: c.contador.sem_pagamento ? 'nenhum pagamento · cadastrado ' : 'último pagamento ' }),
      cronometro(c.contador)),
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
      folha.fechar(true);
      await ctx.atualizar();
      if (typeof depois === 'function') depois();
    }));
  });
};

// ---------- Ficha do cliente
// É uma janela "viva": depois de qualquer alteração (confirmar, negar, reabrir, lançar, corrigir),
// ela é remontada com o saldo e o cronômetro novos, mesmo estando por baixo de outra janela.
ctx.abrirCliente = function (id) {
  const folha = abrirFolha('Cliente', async (corpo) => {
    const { cliente: c, lancamentos } = await api('GET', '/api/clientes/' + encodeURIComponent(id));
    folha.titulo(c.nome);
    const s = c.saldo;
    const v = c.vencimento;
    const k = c.contador;
    const devendo = s.em_aberto_centavos > 0;

    const explicaRelogio = k.sem_pagamento
      ? `Cadastrado em ${instanteBR(c.criado_em)}. O cronômetro recomeça quando um pagamento for confirmado.`
      : k.so_data
        ? `Pago em ${instanteBR(c.ultimo_pagamento_em).split(' às ')[0]}, lançado sem horário: a conta é em dias inteiros.`
        : `Pago em ${instanteBR(c.ultimo_pagamento_em)}. O cronômetro conta desde a hora do pagamento, e não do clique em confirmar.`;

    juntar(corpo,
      c.alerta ? el('div', { class: 'aviso aviso-grave' }, icone('alerta'), el('span', { text: `Há ${plural(k.dias, 'dia', 'dias')} sem pagamento confirmado (o aviso é a partir de ${plural(c.limite_dias, 'dia', 'dias')}).` })) : null,
      v && v.em_atraso ? el('div', { class: 'aviso aviso-atencao' }, icone('alerta'), el('span', { text: `Vencimento de ${dataBR(v.ultimo)} sem pagamento: ${plural(v.dias_de_atraso, 'dia', 'dias')} de atraso.` })) : null,
      v && v.vence_hoje ? el('div', { class: 'aviso aviso-hoje' }, icone('calendario'), el('span', { text: `O vencimento é hoje (${dataBR(v.ultimo)}) e ainda não há pagamento para ele.` })) : null,

      el('div', { class: 'contador-grande' + (c.alerta ? ' em-alerta' : '') },
        el('div', { class: 'contador-linha' },
          el('span', { class: 'pulso' + (k.so_data ? ' parado' : ''), 'aria-hidden': 'true' }),
          el('span', { class: 'contador-rotulo', text: k.sem_pagamento ? 'Nenhum pagamento confirmado · cadastrado' : 'Último pagamento confirmado' }),
          cronometro(k, 'cronometro-grande')),
        k.so_data ? null : el('small', { class: 'contador-legenda', text: 'horas : minutos : segundos' }),
        el('small', { text: explicaRelogio }),
        devendo ? el('div', { class: 'meta' },
          el('span', { class: 'barra' }, el('span', { class: 'barra-cheia barra-meta', 'data-meta-desde': k.desde, 'data-meta-dias': String(c.limite_dias),
            style: `width:${Math.min(100, (k.total_minutos / (c.limite_dias * 1440)) * 100).toFixed(2)}%` })),
          el('small', { text: `Aviso aos ${plural(c.limite_dias, 'dia', 'dias')} sem pagar${c.alerta_dias ? ' (prazo próprio deste cliente)' : ' (prazo geral dos Ajustes)'}.` })) : null),

      v ? el('p', { class: 'linha-vencimento' }, icone('calendario'),
        el('span', { text: `Vence todo dia ${v.dia}. Próximo: ${dataBR(v.proximo)} (${v.dias_para_proximo === 1 ? 'amanhã' : 'em ' + v.dias_para_proximo + ' dias'}).` })) : null,

      el('div', { class: 'ladrilhos' },
        el('div', { class: 'ladrilho' }, el('span', { class: 'ladrilho-rotulo', text: 'Combinado' }), valorAnimado(`cliente:${c.id}:combinado`, s.combinado_centavos)),
        el('div', { class: 'ladrilho ladrilho-verde' }, el('span', { class: 'ladrilho-rotulo', text: 'Pago (confirmado)' }), valorAnimado(`cliente:${c.id}:pago`, s.pago_centavos), el('small', { text: plural(c.qtd_pagamentos, 'pagamento', 'pagamentos') })),
        el('div', { class: 'ladrilho ladrilho-forte' }, el('span', { class: 'ladrilho-rotulo', text: s.quitado ? 'Situação' : 'Em aberto' }),
          s.quitado ? el('strong', { class: 'ladrilho-valor', text: 'Quitado' }) : valorAnimado(`cliente:${c.id}:aberto`, s.em_aberto_centavos),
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
            await ctx.atualizar();
          } }, icone('lixo'))))));
    }

    const editar = el('details', { class: 'historico' }, el('summary', { text: 'Editar a ficha' }));
    juntar(editar, ...formulario(c, async (campos) => {
      await api('PATCH', '/api/clientes/' + c.id, campos);
      avisar('Ficha atualizada.', 'ok');
      await ctx.atualizar();
    }),
    botao(c.arquivado ? 'Reativar cliente' : 'Arquivar cliente', async () => {
      if (!c.arquivado) {
        const ok = await perguntar({ titulo: 'Arquivar este cliente?', texto: 'Ele sai das listas e dos alertas. Os pagamentos continuam guardados e você pode reativar depois.', sim: 'Arquivar' });
        if (!ok) return;
      }
      await api('PATCH', '/api/clientes/' + c.id, { arquivado: !c.arquivado });
      avisar(c.arquivado ? 'Cliente reativado.' : 'Cliente arquivado.', 'ok');
      folha.fechar(true);
      await ctx.atualizar();
    }, ''));
    juntar(corpo, editar);
  }, { larga: true, chave: 'cliente:' + id, viva: true });
  return folha;
};
