// PAINEL — tela inicial (PROCESSO C, etapa C2): o que espera decisão, o mês e quem está há mais tempo sem pagar.
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, reais, vazio, nomeDoMes, juntar, valorAnimado } from './ui.js';
import { cartaoLancamento, seletorDeMes } from './tela-lancamentos.js';
import { linhaCliente } from './tela-clientes.js';

export async function telaPainel(area) {
  const p = await api('GET', '/api/painel?mes=' + ctx.mes);
  const b = p.balanco;

  juntar(area,
    el('div', { class: 'cabeca-tela' },
      el('h1', { text: 'Painel' }),
      el('div', { class: 'linha-botoes' },
        el('button', { class: 'botao botao-primario', type: 'button', onclick: () => ctx.enviarComprovantes() }, icone('enviar'), 'Enviar comprovante'),
        el('button', { class: 'botao', type: 'button', onclick: () => ctx.lancarAMao() }, icone('mais'), 'Lançar à mão'))));

  // 1) o que espera a decisão dela vem primeiro
  const fila = el('section', { class: 'bloco bloco-fila' + (p.a_confirmar.qtd ? ' tem-fila' : '') },
    el('h2', {}, 'A confirmar ', el('span', { class: 'contagem contagem-amarelo', text: String(p.a_confirmar.qtd) }),
      p.a_confirmar.qtd ? el('span', { class: 'ao-lado', text: reais(p.a_confirmar.centavos) + ' esperando' }) : null));
  if (!p.a_confirmar.qtd) juntar(fila, vazio('Nada esperando confirmação. Quando um comprovante chegar, ele aparece aqui em amarelo.'));
  else juntar(fila, el('div', { class: 'lista-cartoes' }, p.a_confirmar.lancamentos.map(cartaoLancamento)));
  juntar(area, fila);

  // 2) o mês — os ladrilhos de entradas e saídas levam para a lista de onde o número vem
  const ladrilho = (rotulo, chave, centavos, classe, nota, aoClicar) => el(aoClicar ? 'button' : 'div',
    { class: 'ladrilho ' + (classe || '') + (aoClicar ? ' ladrilho-clicavel' : ''), type: aoClicar ? 'button' : null, onclick: aoClicar || null },
    el('span', { class: 'ladrilho-rotulo', text: rotulo }), valorAnimado(`painel:${chave}:${ctx.mes}`, centavos),
    nota ? el('small', {}, nota, aoClicar ? icone('direita') : null) : null);
  juntar(area, el('section', { class: 'bloco' },
    el('div', { class: 'cabeca-bloco' }, el('h2', { text: 'Mês' }), seletorDeMes(() => ctx.atualizar())),
    el('div', { class: 'ladrilhos' },
      ladrilho('Entradas confirmadas', 'entradas', b.entradas_centavos, 'ladrilho-verde', `${b.qtd_entradas} pagamento${b.qtd_entradas === 1 ? '' : 's'}`, () => ctx.filtrarLancamentos('verde')),
      ladrilho('Saídas', 'saidas', b.saidas_centavos, '', `${b.qtd_saidas} lançada${b.qtd_saidas === 1 ? '' : 's'}`, () => { location.hash = '#saidas'; }),
      ladrilho('Balanço', 'balanco', b.balanco_centavos, b.balanco_centavos < 0 ? 'ladrilho-negativo' : 'ladrilho-forte', 'entradas − saídas')),
    el('p', { class: 'explica', text: `Só entra no balanço de ${nomeDoMes(ctx.mes)} o que você confirmou. O que está amarelo fica de fora até a sua decisão.` })));

  // 3) clientes
  const cli = el('section', { class: 'bloco' },
    el('div', { class: 'cabeca-bloco' },
      el('h2', {}, 'Há mais tempo sem pagar'),
      el('span', { class: 'ao-lado', text: p.clientes.devendo ? `${p.clientes.devendo} cliente${p.clientes.devendo === 1 ? '' : 's'} com saldo · ${reais(p.clientes.em_aberto_centavos)} em aberto` : '' })));
  if (!p.clientes.total) juntar(cli, vazio('Nenhum cliente cadastrado ainda. Cadastre na aba Clientes.'));
  else if (!p.clientes.mais_tempo_sem_pagar.length) juntar(cli, vazio('Nenhum cliente com saldo em aberto.'));
  else juntar(cli, el('div', { class: 'lista-clientes' }, p.clientes.mais_tempo_sem_pagar.map(linhaCliente)));
  juntar(area, cli);
}
