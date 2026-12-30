// PROCESSO A — RECEBIMENTO · ETAPA A4 — CONFERÊNCIA
// Olha os dados lidos e levanta AVISOS. Não bloqueia nada: quem decide é a dona do escritório.
// Sem extrato bancário, esta etapa é a única checagem automática antes da decisão dela.
//
// Entra: leitura (A3) + ajustes (contas favorecidas)      Sai: { avisos: [...], banco_pelo_codigo }
// Esta etapa não lança erros.
//
// Níveis de aviso:  grave (vermelho no cartão) · atencao (laranja) · info (cinza)
//
// PARA CRIAR UMA CHECAGEM NOVA: acrescente um bloco em conferir() e um item em TEXTOS.

import { normalizarNome, documentosBatem } from '../../base/texto.js';
import { instanteDe, dataLocalDe } from '../../base/datas.js';

export const TEXTOS = {
  agendado: 'O comprovante é de um AGENDAMENTO. Agendar não é pagar: confira se o dinheiro entrou antes de confirmar.',
  sem_valor: 'Não foi possível ler o valor. Preencha antes de confirmar.',
  sem_data: 'Não foi possível ler a data do pagamento. Preencha antes de confirmar.',
  data_futura: 'A data do pagamento está no futuro.',
  favorecido_diferente: 'O favorecido não é nenhuma das contas cadastradas nos Ajustes.',
  favorecido_sem_conferir: 'Não deu para conferir o favorecido: o comprovante não mostra o documento de quem recebeu.',
  sem_contas: 'Nenhuma conta favorecida foi cadastrada nos Ajustes; o favorecido não foi conferido.',
  codigo_pix_formato: 'O código da transação Pix não tem o formato esperado (E + 31 caracteres).',
  codigo_pix_horario: 'O horário embutido no código Pix não bate com o horário do comprovante.',
  leitura_incerta: 'A leitura ficou incerta. Confira os dados com o comprovante.',
  leitura_falhou: 'O comprovante não foi lido automaticamente. Preencha os dados à mão ou tente ler de novo.',
  nao_parece_comprovante: 'Este arquivo não parece um comprovante de pagamento.',
  possivel_duplicado: 'Já existe um lançamento com o mesmo valor, data e pagador. Pode ser o mesmo pagamento.',
};

// ISPB (8 primeiros dígitos do código Pix) -> banco. Lista informativa, só para exibir.
// ISPB desconhecido NÃO é erro: cooperativas e bancos menores têm códigos próprios.
export const BANCOS_POR_ISPB = {
  '00000000': 'Banco do Brasil',
  '00360305': 'Caixa Econômica Federal',
  '60746948': 'Bradesco',
  '60701190': 'Itaú',
  '90400888': 'Santander',
  '18236120': 'Nubank',
  '00416968': 'Banco Inter',
  '02038232': 'Sicoob (Bancoob)',
  '01181521': 'Sicredi',
  '31872495': 'C6 Bank',
  '08561701': 'PagBank',
  '10573521': 'Mercado Pago',
  '22896431': 'PicPay',
};

// Código Pix (End-to-End): "E" + 8 dígitos do banco de origem + AAAAMMDDHHmm (horário UTC) + 11 caracteres.
export function analisarCodigoPix(codigo) {
  if (!codigo) return null;
  const m = /^E(\d{8})(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})[0-9A-Za-z]{11}$/.exec(codigo);
  if (!m) return { valido: false };
  const [, ispb, ano, mes, dia, hora, min] = m;
  const instante = new Date(Date.UTC(+ano, +mes - 1, +dia, +hora, +min));
  const coerente = instante.getUTCMonth() === +mes - 1 && instante.getUTCDate() === +dia && +hora < 24 && +min < 60;
  if (!coerente) return { valido: false };
  return { valido: true, ispb, banco: BANCOS_POR_ISPB[ispb] || null, instante: instante.toISOString() };
}

function aviso(codigo, nivel) {
  return { codigo, nivel, texto: TEXTOS[codigo] };
}

export function favorecidoReconhecido(recebedor, favorecidos) {
  if (!favorecidos || !favorecidos.length) return 'sem_contas';
  if (recebedor.documento) {
    return favorecidos.some((f) => documentosBatem(f.documento, recebedor.documento)) ? 'ok' : 'diferente';
  }
  const nome = normalizarNome(recebedor.nome);
  if (nome && favorecidos.some((f) => normalizarNome(f.nome) === nome)) return 'ok';
  return 'sem_conferir';
}

export function conferir(leitura, ajustes, agora) {
  const avisos = [];
  let banco_pelo_codigo = null;

  if (leitura.eh_comprovante === false) avisos.push(aviso('nao_parece_comprovante', 'atencao'));
  if (leitura.situacao === 'agendado') avisos.push(aviso('agendado', 'grave'));
  if (!leitura.valor_centavos) avisos.push(aviso('sem_valor', 'grave'));
  if (!leitura.data_local) avisos.push(aviso('sem_data', 'atencao'));
  else if (leitura.data_local > dataLocalDe(agora)) avisos.push(aviso('data_futura', 'atencao'));

  // Favorecido: só faz sentido para o que passa por banco.
  if (leitura.tipo !== 'dinheiro') {
    const r = favorecidoReconhecido(leitura.recebedor, ajustes.favorecidos);
    if (r === 'diferente') avisos.push(aviso('favorecido_diferente', 'grave'));
    else if (r === 'sem_conferir') avisos.push(aviso('favorecido_sem_conferir', 'info'));
    else if (r === 'sem_contas') avisos.push(aviso('sem_contas', 'info'));
  }

  // Código Pix: formato e horário.
  if (leitura.id_transacao && /^E/i.test(leitura.id_transacao)) {
    const c = analisarCodigoPix(leitura.id_transacao);
    if (!c || !c.valido) avisos.push(aviso('codigo_pix_formato', 'atencao'));
    else {
      banco_pelo_codigo = c.banco;
      if (leitura.data_local && leitura.hora_local) {
        const pago = new Date(instanteDe(leitura.data_local, leitura.hora_local)).getTime();
        const diferencaMin = Math.abs(pago - new Date(c.instante).getTime()) / 60000;
        if (diferencaMin > 15) avisos.push(aviso('codigo_pix_horario', 'atencao'));
      }
    }
  }

  if (leitura.confianca === 'baixa' || (leitura.confianca === 'media' && leitura.duvida)) {
    const a = aviso('leitura_incerta', 'atencao');
    if (leitura.duvida) a.texto += ' Dúvida do leitor: ' + leitura.duvida;
    avisos.push(a);
  }
  return { avisos, banco_pelo_codigo };
}
