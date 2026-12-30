// BASE — Texto: nomes, documentos (CPF/CNPJ) e telefones.

export function limpar(texto, limite = 200) {
  if (texto === null || texto === undefined) return null;
  const t = String(texto).replace(/\s+/g, ' ').trim();
  return t === '' ? null : t.slice(0, limite);
}

// "José  d'Ávila Jr." -> "JOSE D AVILA JR" (para comparar nomes)
export function normalizarNome(texto) {
  if (!texto) return '';
  return String(texto)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Documento como aparece no comprovante -> padrão de 11 (CPF) ou 14 (CNPJ) posições,
// com dígitos onde estão visíveis e "*" onde o banco escondeu. Devolve null se não for documento.
export function padraoDocumento(texto) {
  if (!texto) return null;
  const p = String(texto).replace(/[xX•●#_]/g, '*').replace(/[^\d*]/g, '');
  if (p.length !== 11 && p.length !== 14) return null;
  if (!/\d/.test(p)) return null;
  return p;
}

// Dois documentos "batem" quando têm o mesmo tamanho, nenhuma posição visível
// nos dois é diferente e há pelo menos 5 posições comparáveis.
export function documentosBatem(a, b) {
  const pa = padraoDocumento(a);
  const pb = padraoDocumento(b);
  if (!pa || !pb || pa.length !== pb.length) return false;
  let comparaveis = 0;
  for (let i = 0; i < pa.length; i++) {
    if (pa[i] === '*' || pb[i] === '*') continue;
    if (pa[i] !== pb[i]) return false;
    comparaveis++;
  }
  return comparaveis >= 5;
}

// Forma de guardar e mostrar. CPF completo nunca é guardado: ficam só os 6 dígitos do meio.
// CNPJ é dado público e fica como veio.
export function mascararDocumento(texto) {
  const p = padraoDocumento(texto);
  if (!p) return null;
  if (p.length === 11) {
    const completo = !p.includes('*');
    const q = completo ? '***' + p.slice(3, 9) + '**' : p;
    return `${q.slice(0, 3)}.${q.slice(3, 6)}.${q.slice(6, 9)}-${q.slice(9)}`;
  }
  return `${p.slice(0, 2)}.${p.slice(2, 5)}.${p.slice(5, 8)}/${p.slice(8, 12)}-${p.slice(12)}`;
}

export function soDigitos(texto) {
  return String(texto || '').replace(/\D/g, '');
}

// Telefones do WhatsApp: o mesmo número brasileiro pode vir com ou sem o nono dígito.
export function mesmoTelefone(a, b) {
  const forma = (t) => {
    let d = soDigitos(t);
    if (d.length === 10 || d.length === 11) d = '55' + d;
    if (d.startsWith('55') && d.length === 13 && d[4] === '9') d = d.slice(0, 4) + d.slice(5);
    return d;
  };
  const fa = forma(a);
  const fb = forma(b);
  return fa.length >= 10 && fa === fb;
}
