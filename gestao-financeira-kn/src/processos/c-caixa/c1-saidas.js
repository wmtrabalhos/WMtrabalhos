// PROCESSO C — CAIXA · ETAPA C1 — SAÍDAS
// As despesas do escritório são lançadas à mão (não há extrato bancário).
// Toda criação, alteração e exclusão fica no histórico, com o valor anterior.
//
// Erros desta etapa: C1-01 (campo obrigatório), C1-02 (não encontrada)

import { falha } from '../../erros.js';
import { novoId, registrarHistorico } from '../../base/comum.js';
import { lerValor } from '../../base/dinheiro.js';
import { dataValida, mesDe } from '../../base/datas.js';
import { limpar } from '../../base/texto.js';

export const CATEGORIAS = ['Aluguel', 'Salários', 'Impostos e taxas', 'Custas processuais', 'Contas (luz, água, internet)', 'Material', 'Serviços', 'Outros'];

function montar(saida, campos) {
  if ('descricao' in campos) saida.descricao = limpar(campos.descricao, 160);
  if ('categoria' in campos) saida.categoria = limpar(campos.categoria, 60) || 'Outros';
  if ('valor' in campos) saida.valor_centavos = lerValor(campos.valor);
  if ('data' in campos) saida.data_local = campos.data;
  if (!saida.descricao || !saida.valor_centavos || saida.valor_centavos <= 0 || !dataValida(saida.data_local)) falha('C1-01');
  saida.mes = mesDe(saida.data_local);
}

export async function criarSaida(amb, campos = {}) {
  const agora = amb.agora();
  const saida = { id: novoId('sai', agora), criado_em: agora.toISOString(), descricao: null, categoria: 'Outros', valor_centavos: null, data_local: null, mes: null };
  montar(saida, campos);
  await amb.gaveta.gravar('saidas', saida);
  await registrarHistorico(amb, { acao: 'criou_saida', alvo_tipo: 'saida', alvo_id: saida.id, detalhes: { descricao: saida.descricao, valor_centavos: saida.valor_centavos, data_local: saida.data_local } });
  return saida;
}

export async function alterarSaida(amb, id, campos = {}) {
  const saida = await amb.gaveta.ler('saidas', id);
  if (!saida) falha('C1-02', id);
  const antes = { descricao: saida.descricao, categoria: saida.categoria, valor_centavos: saida.valor_centavos, data_local: saida.data_local };
  montar(saida, campos);
  await amb.gaveta.gravar('saidas', saida);
  await registrarHistorico(amb, { acao: 'alterou_saida', alvo_tipo: 'saida', alvo_id: id, detalhes: { antes, depois: { descricao: saida.descricao, categoria: saida.categoria, valor_centavos: saida.valor_centavos, data_local: saida.data_local } } });
  return saida;
}

export async function apagarSaida(amb, id) {
  const saida = await amb.gaveta.ler('saidas', id);
  if (!saida) falha('C1-02', id);
  await amb.gaveta.apagar('saidas', id);
  await registrarHistorico(amb, { acao: 'apagou_saida', alvo_tipo: 'saida', alvo_id: id, detalhes: { descricao: saida.descricao, categoria: saida.categoria, valor_centavos: saida.valor_centavos, data_local: saida.data_local } });
}

export async function listarSaidas(amb, mes) {
  const lista = await amb.gaveta.listar('saidas', mes ? { mes } : {}, { limite: 500 });
  return lista.sort((a, b) => (a.data_local === b.data_local ? (a.criado_em < b.criado_em ? 1 : -1) : (a.data_local < b.data_local ? 1 : -1)));
}
