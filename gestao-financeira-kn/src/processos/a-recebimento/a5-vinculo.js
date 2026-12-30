// PROCESSO A — RECEBIMENTO · ETAPA A5 — VÍNCULO
// Tenta descobrir de qual cliente é o pagamento. Quem paga nem sempre é o cliente
// (pode ser um parente ou uma empresa), então cada ficha guarda os "pagadores conhecidos".
//
// Entra: leitura (A3) + legenda      Sai: { cliente_id, como } ou null (a dona escolhe na hora de confirmar)
// Esta etapa não lança erros. Com mais de um candidato, não escolhe nenhum.

import { normalizarNome, documentosBatem } from '../../base/texto.js';

export async function sugerirCliente(amb, leitura, legenda) {
  const clientes = (await amb.gaveta.listar('clientes')).filter((c) => !c.arquivado);
  const pagNome = normalizarNome(leitura.pagador && leitura.pagador.nome);
  const pagDoc = leitura.pagador && leitura.pagador.documento;

  const por = (teste) => clientes.filter(teste);
  const unico = (lista, como) => (lista.length === 1 ? { cliente_id: lista[0].id, como } : null);

  // 1) documento do pagador = documento do cliente ou de um pagador conhecido
  if (pagDoc) {
    const achados = por((c) => documentosBatem(c.documento, pagDoc) ||
      (c.pagadores || []).some((p) => documentosBatem(p.documento, pagDoc)));
    const r = unico(achados, 'documento');
    if (r) return r;
    if (achados.length > 1) return null;
  }
  // 2) nome do pagador = nome do cliente ou de um pagador conhecido
  if (pagNome) {
    const achados = por((c) => normalizarNome(c.nome) === pagNome ||
      (c.pagadores || []).some((p) => normalizarNome(p.nome) === pagNome));
    const r = unico(achados, 'nome');
    if (r) return r;
    if (achados.length > 1) return null;
  }
  // 3) o nome completo do cliente aparece na legenda ou na descrição do pagamento
  const texto = normalizarNome([legenda, leitura.observacao].filter(Boolean).join(' '));
  if (texto) {
    const achados = por((c) => {
      const n = normalizarNome(c.nome);
      return n.includes(' ') && (' ' + texto + ' ').includes(' ' + n + ' ');
    });
    const r = unico(achados, 'legenda');
    if (r) return r;
  }
  return null;
}

// Depois que a dona escolhe o cliente de um pagador desconhecido, a ferramenta lembra.
export function acrescentarPagador(cliente, pagador) {
  if (!pagador || (!pagador.nome && !pagador.documento)) return false;
  const nome = normalizarNome(pagador.nome);
  if (nome && nome === normalizarNome(cliente.nome)) return false;
  const lista = cliente.pagadores || [];
  const jaTem = lista.some((p) =>
    (pagador.documento && documentosBatem(p.documento, pagador.documento)) ||
    (nome && normalizarNome(p.nome) === nome));
  if (jaTem) return false;
  cliente.pagadores = [...lista, { nome: pagador.nome || null, documento: pagador.documento || null }];
  return true;
}
