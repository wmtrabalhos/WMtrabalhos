// BASE — Datas. O escritório trabalha no horário de Brasília (UTC-3, sem horário de verão).
// Datas "locais" são textos AAAA-MM-DD; instantes são textos ISO em UTC.

export const FUSO_MINUTOS = -180;
const MS_MIN = 60 * 1000;
const MS_DIA = 24 * 60 * MS_MIN;

export function dataValida(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && a >= 2000 && a <= 2100;
}

export function horaValida(texto) {
  if (typeof texto !== 'string') return false;
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60 && (m[3] === undefined || Number(m[3]) < 60);
}

export function mesValido(texto) {
  return typeof texto === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto);
}

// Data e hora de Brasília -> instante ISO em UTC. Sem hora, usa meio-dia.
export function instanteDe(dataLocal, horaLocal) {
  if (!dataValida(dataLocal)) return null;
  const [a, m, d] = dataLocal.split('-').map(Number);
  let h = 12, mi = 0, s = 0;
  if (horaValida(horaLocal)) {
    const p = horaLocal.split(':').map(Number);
    h = p[0]; mi = p[1]; s = p[2] || 0;
  }
  const ms = Date.UTC(a, m - 1, d, h, mi, s) - FUSO_MINUTOS * MS_MIN;
  return new Date(ms).toISOString();
}

// Instante -> data de Brasília (AAAA-MM-DD)
export function dataLocalDe(instante) {
  const dt = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(dt.getTime())) return null;
  return new Date(dt.getTime() + FUSO_MINUTOS * MS_MIN).toISOString().slice(0, 10);
}

export function horaLocalDe(instante) {
  const dt = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(dt.getTime())) return null;
  return new Date(dt.getTime() + FUSO_MINUTOS * MS_MIN).toISOString().slice(11, 19);
}

export function mesDe(dataLocal) {
  return typeof dataLocal === 'string' && dataLocal.length >= 7 ? dataLocal.slice(0, 7) : null;
}

// Tempo decorrido desde um instante: dias, horas e minutos inteiros.
export function decorrido(desde, agora) {
  const ini = new Date(desde).getTime();
  const fim = (agora instanceof Date ? agora : new Date(agora)).getTime();
  if (Number.isNaN(ini) || Number.isNaN(fim)) return null;
  const total = Math.max(0, Math.floor((fim - ini) / MS_MIN));
  return {
    dias: Math.floor(total / (60 * 24)),
    horas: Math.floor((total % (60 * 24)) / 60),
    minutos: total % 60,
    total_minutos: total,
  };
}

// Último dia de vencimento que já chegou (dia fixo do mês; meses curtos usam o último dia).
export function ultimoVencimento(dia, hojeLocal) {
  const [a, m, d] = hojeLocal.split('-').map(Number);
  const noMes = (ano, mes) => {
    const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    return Math.min(dia, ultimo);
  };
  let ano = a, mes = m;
  if (noMes(ano, mes) > d) {
    mes -= 1;
    if (mes === 0) { mes = 12; ano -= 1; }
  }
  const dd = noMes(ano, mes);
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

// Próximo dia de vencimento DEPOIS de hoje (dia fixo do mês; meses curtos usam o último dia).
export function proximoVencimento(dia, hojeLocal) {
  const [a, m, d] = hojeLocal.split('-').map(Number);
  const noMes = (ano, mes) => Math.min(dia, new Date(Date.UTC(ano, mes, 0)).getUTCDate());
  let ano = a, mes = m;
  if (noMes(ano, mes) <= d) {
    mes += 1;
    if (mes === 13) { mes = 1; ano += 1; }
  }
  return `${ano}-${String(mes).padStart(2, '0')}-${String(noMes(ano, mes)).padStart(2, '0')}`;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
// "2026-12-30" -> "30 de dezembro de 2026" (para recibos)
export function dataPorExtenso(dataLocal) {
  if (!dataValida(dataLocal)) return null;
  const [a, m, d] = dataLocal.split('-').map(Number);
  return `${d === 1 ? '1º' : d} de ${MESES[m - 1]} de ${a}`;
}

// "2026-12-30" -> "30/12/2026"
export function dataBR(dataLocal) {
  if (!dataValida(dataLocal)) return null;
  const [a, m, d] = dataLocal.split('-');
  return `${d}/${m}/${a}`;
}

export function somarDias(dataLocal, dias) {
  const [a, m, d] = dataLocal.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d) + dias * MS_DIA).toISOString().slice(0, 10);
}

export function diasEntre(dataA, dataB) {
  const t = (x) => { const [a, m, d] = x.split('-').map(Number); return Date.UTC(a, m - 1, d); };
  return Math.round((t(dataB) - t(dataA)) / MS_DIA);
}
