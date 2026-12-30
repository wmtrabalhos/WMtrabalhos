// PAINEL — PROCESSO C (CAIXA), etapa C1: saídas do mês, lançadas à mão.
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, reais, dataBR, avisar, abrirFolha, perguntar, campo, botao, vazio, valorParaCampo, hojeLocal, mostrarErro, juntar } from './ui.js';
import { seletorDeMes } from './tela-lancamentos.js';

function folhaSaida(saida, categorias) {
  abrirFolha(saida ? 'Alterar saída' : 'Nova saída', async (corpo, folha) => {
    const desc = el('input', { class: 'campo', type: 'text', maxlength: '160', placeholder: 'Ex.: aluguel da sala', value: saida ? saida.descricao : '' });
    const cat = el('select', { class: 'campo' }, categorias.map((c) => el('option', { value: c, text: c, selected: saida ? saida.categoria === c : c === 'Outros' })));
    const valor = el('input', { class: 'campo', type: 'text', inputmode: 'decimal', placeholder: '0,00', value: saida ? valorParaCampo(saida.valor_centavos) : '' });
    const data = el('input', { class: 'campo', type: 'date', value: saida ? saida.data_local : hojeLocal() });
    juntar(corpo, campo('Descrição', desc), campo('Categoria', cat), campo('Valor (R$)', valor), campo('Data', data),
      el('div', { class: 'linha-botoes' }, botao('Salvar', async () => {
        const campos = { descricao: desc.value, categoria: cat.value, valor: valor.value, data: data.value };
        if (saida) await api('PATCH', '/api/saidas/' + saida.id, campos); else await api('POST', '/api/saidas', campos);
        avisar('Saída salva.', 'ok');
        folha.fechar();
        ctx.atualizar();
      }, 'botao-primario')));
  });
}

export async function telaSaidas(area) {
  const { saidas, categorias } = await api('GET', '/api/saidas?mes=' + ctx.mes);
  const total = saidas.reduce((n, s) => n + s.valor_centavos, 0);
  juntar(area,
    el('div', { class: 'cabeca-tela' }, el('h1', { text: 'Saídas' }),
      el('button', { class: 'botao botao-primario', type: 'button', onclick: () => folhaSaida(null, categorias) }, icone('mais'), 'Nova saída')),
    seletorDeMes(() => ctx.atualizar()),
    el('div', { class: 'ladrilhos' }, el('div', { class: 'ladrilho' }, el('span', { class: 'ladrilho-rotulo', text: 'Total de saídas no mês' }), el('strong', { class: 'ladrilho-valor', text: reais(total) }))),
    saidas.length ? el('ul', { class: 'lista-saidas' }, saidas.map((s) => el('li', {},
      el('span', { class: 'saida-info' }, el('strong', { text: s.descricao }), el('small', { text: `${dataBR(s.data_local)} · ${s.categoria}` })),
      el('strong', { class: 'saida-valor', text: reais(s.valor_centavos) }),
      el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Alterar ' + s.descricao, onclick: () => folhaSaida(s, categorias) }, icone('lapis')),
      el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Apagar ' + s.descricao, onclick: async () => {
        const ok = await perguntar({ titulo: 'Apagar esta saída?', texto: `${s.descricao} — ${reais(s.valor_centavos)}. A exclusão fica registrada no histórico.`, sim: 'Apagar', perigo: true });
        if (!ok) return;
        try { await api('DELETE', '/api/saidas/' + s.id); avisar('Saída apagada.', 'ok'); ctx.atualizar(); } catch (e) { mostrarErro(e); }
      } }, icone('lixo'))))) : vazio('Nenhuma saída lançada neste mês.'));
}
