// PROCESSO D — ACESSO · ETAPA D2 — AJUSTES
// Tudo o que muda de um escritório para outro fica aqui, e não no código:
//   - nome do escritório
//   - contas favorecidas (para onde os clientes pagam): apelido, nome e CPF/CNPJ
//   - dias sem pagamento para acender o alerta
//   - WhatsApp: de quais números a ferramenta aceita comprovantes
// ADAPTAR A FERRAMENTA PARA OUTRO ESCRITÓRIO É PREENCHER ESTA TELA.
//
// Erros desta etapa: D2-01 (campo inválido)

import { falha } from '../../erros.js';
import { registrarHistorico } from '../../base/comum.js';
import { limpar, mascararDocumento, soDigitos } from '../../base/texto.js';

export const AJUSTES_PADRAO = {
  nome_escritorio: 'Gestão Financeira KN',
  favorecidos: [],            // [{ apelido, nome, documento }]
  alerta_dias: 30,
  whatsapp: {
    remetentes: [],           // números (só dígitos, com DDI) de quem pode mandar comprovantes para o número da ferramenta
    numero_dona: '',          // em coexistência: notas enviadas pelo aplicativo do escritório PARA este número viram lançamento
  },
};

export async function lerAjustes(amb) {
  const salvo = await amb.gaveta.ler('ajustes', 'geral');
  return {
    ...AJUSTES_PADRAO,
    ...(salvo || {}),
    whatsapp: { ...AJUSTES_PADRAO.whatsapp, ...((salvo && salvo.whatsapp) || {}) },
  };
}

export async function gravarAjustes(amb, campos = {}) {
  const atual = await lerAjustes(amb);
  const novo = { ...atual, id: 'geral', criado_em: atual.criado_em || amb.agora().toISOString() };

  if ('nome_escritorio' in campos) novo.nome_escritorio = limpar(campos.nome_escritorio, 80) || AJUSTES_PADRAO.nome_escritorio;
  if ('alerta_dias' in campos) {
    const n = Number(campos.alerta_dias);
    if (!Number.isInteger(n) || n < 1 || n > 3650) falha('D2-01', 'alerta_dias');
    novo.alerta_dias = n;
  }
  if ('favorecidos' in campos) {
    if (!Array.isArray(campos.favorecidos)) falha('D2-01', 'favorecidos');
    novo.favorecidos = campos.favorecidos.slice(0, 10).map((f) => {
      const documento = mascararDocumento(f && f.documento);
      if (!documento) falha('D2-01', 'documento de conta favorecida');
      return { apelido: limpar(f.apelido, 40) || 'Conta', nome: limpar(f.nome, 120), documento };
    });
  }
  if ('whatsapp' in campos && campos.whatsapp) {
    const w = campos.whatsapp;
    novo.whatsapp = {
      remetentes: Array.isArray(w.remetentes) ? w.remetentes.map(soDigitos).filter((d) => d.length >= 10).slice(0, 20) : atual.whatsapp.remetentes,
      numero_dona: 'numero_dona' in w ? soDigitos(w.numero_dona).slice(0, 15) : atual.whatsapp.numero_dona,
    };
  }
  await amb.gaveta.gravar('ajustes', novo);
  await registrarHistorico(amb, { acao: 'alterou_ajustes', alvo_tipo: 'ajustes', alvo_id: 'geral', detalhes: { campos: Object.keys(campos) } });
  return lerAjustes(amb);
}
