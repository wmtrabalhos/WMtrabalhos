// BASE — Valor por extenso, como se escreve em recibo: 34000 centavos -> "trezentos e quarenta reais".
// Vai de 1 centavo até 999.999.999,99.

const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

// 0 a 999
function trio(n) {
  if (n === 0) return '';
  if (n === 100) return 'cem';
  const partes = [];
  const c = Math.floor(n / 100);
  const resto = n % 100;
  if (c) partes.push(CENTENAS[c]);
  if (resto) {
    if (resto < 20) partes.push(UNIDADES[resto]);
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      partes.push(DEZENAS[d] + (u ? ' e ' + UNIDADES[u] : ''));
    }
  }
  return partes.join(' e ');
}

// Número inteiro de 0 a 999.999.999 por extenso (masculino).
export function inteiroPorExtenso(n) {
  n = Math.floor(Number(n) || 0);
  if (n === 0) return 'zero';
  if (n > 999999999) return String(n);
  const milhoes = Math.floor(n / 1000000);
  const milhares = Math.floor((n % 1000000) / 1000);
  const unidades = n % 1000;
  const grupos = [];
  if (milhoes) grupos.push({ valor: milhoes, texto: trio(milhoes) + (milhoes === 1 ? ' milhão' : ' milhões') });
  if (milhares) grupos.push({ valor: milhares, texto: milhares === 1 ? 'mil' : trio(milhares) + ' mil' });
  if (unidades) grupos.push({ valor: unidades, texto: trio(unidades) });
  let saida = grupos[0].texto;
  for (let i = 1; i < grupos.length; i++) {
    const g = grupos[i];
    const ultimo = i === grupos.length - 1;
    // "e" antes do último grupo quando ele é menor que 100 ou centena cheia: "mil e duzentos", "mil e cinco"
    const comE = ultimo && (g.valor < 100 || g.valor % 100 === 0);
    saida += (comE ? ' e ' : (ultimo ? ' ' : ', ')) + g.texto;
  }
  return saida;
}

// Centavos -> "mil e duzentos reais e cinquenta centavos"
export function porExtenso(centavos) {
  const total = Math.round(Math.abs(Number(centavos) || 0));
  const reais = Math.floor(total / 100);
  const cents = total % 100;
  const partes = [];
  if (reais) {
    const exatoEmMilhoes = reais >= 1000000 && reais % 1000000 === 0;
    partes.push(inteiroPorExtenso(reais) + (exatoEmMilhoes ? ' de' : '') + (reais === 1 ? ' real' : ' reais'));
  }
  if (cents) partes.push(inteiroPorExtenso(cents) + (cents === 1 ? ' centavo' : ' centavos'));
  if (!partes.length) return 'zero real';
  return partes.join(' e ');
}
