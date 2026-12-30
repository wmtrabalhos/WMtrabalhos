// BASE — Dinheiro. Todo valor é guardado em centavos (número inteiro),
// para nunca haver erro de arredondamento.

// Lê "R$ 1.234,56", "800,00", "350", "1234.56" ou um número e devolve centavos.
// Devolve null quando não dá para entender.
export function lerValor(entrada) {
  if (entrada === null || entrada === undefined) return null;
  if (typeof entrada === 'number') {
    if (!Number.isFinite(entrada) || entrada < 0) return null;
    return Math.round(entrada * 100);
  }
  let t = String(entrada).replace(/[^\d.,]/g, '');
  if (!/\d/.test(t)) return null;
  const virgula = t.lastIndexOf(',');
  const ponto = t.lastIndexOf('.');
  let inteiro;
  let decimal = '';
  if (virgula >= 0 && virgula > ponto) {
    // padrão brasileiro: vírgula separa os centavos
    inteiro = t.slice(0, virgula);
    decimal = t.slice(virgula + 1);
  } else if (ponto >= 0 && t.length - ponto - 1 <= 2 && t.indexOf('.') === ponto) {
    // "1234.56" ou "12.5": um único ponto com até 2 casas é decimal
    inteiro = t.slice(0, ponto);
    decimal = t.slice(ponto + 1);
  } else {
    inteiro = t;
  }
  inteiro = inteiro.replace(/[.,]/g, '');
  decimal = decimal.replace(/[.,]/g, '');
  if (decimal.length > 2) return null;
  if (inteiro === '' && decimal === '') return null;
  if (inteiro.length > 11) return null;
  const centavos = Number(inteiro || '0') * 100 + Number((decimal + '00').slice(0, 2));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

// 123456 -> "R$ 1.234,56"
export function formatarReais(centavos) {
  const n = Math.round(Number(centavos) || 0);
  const sinal = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const inteiro = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dec = String(abs % 100).padStart(2, '0');
  return `${sinal}R$ ${inteiro},${dec}`;
}

export function somar(lista, campo) {
  let total = 0;
  for (const item of lista) total += Number(item[campo]) || 0;
  return total;
}
