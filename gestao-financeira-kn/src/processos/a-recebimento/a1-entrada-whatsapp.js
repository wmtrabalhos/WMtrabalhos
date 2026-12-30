// PROCESSO A — RECEBIMENTO · ETAPA A1 — ENTRADA PELO WHATSAPP (API oficial da Meta)
// A Meta chama o endereço /webhook/whatsapp sempre que chega uma mensagem.
// Esta etapa confere se o aviso é mesmo da Meta, escolhe o que interessa, baixa o arquivo
// e entrega ao fio do processo (fluxo.js).
//
// O QUE É ACEITO (o resto é ignorado sem ser baixado nem lido):
//   1) Mensagem enviada PARA o número da ferramenta por um dos "remetentes" dos Ajustes
//      (secretária, advogadas). Campo do aviso: "messages".
//   2) Em coexistência: mensagem enviada PELO aplicativo do escritório PARA o número da dona.
//      Campo do aviso: "smb_message_echoes".
//   Tipos: imagem, documento (PDF ou imagem) e texto. Mensagens de grupo não chegam pela API oficial.
//   Isso protege os clientes: fotos de documentos e laudos que eles mandam ao escritório
//   nunca são enviadas para leitura.
//
// Configuração na hospedagem (segredos):
//   WHATSAPP_TOKEN_VERIFICACAO   texto que você inventa e digita também no painel da Meta
//   WHATSAPP_SEGREDO_APP         "App Secret" do aplicativo na Meta (confere a assinatura)
//   WHATSAPP_TOKEN_ACESSO        token usado para baixar as mídias
//   WHATSAPP_VERSAO_API          opcional; versão da Graph API (padrão abaixo)
//
// Erros desta etapa: A1-10 (verificação), A1-11 (assinatura), A1-12 (sem configuração),
//                    A1-13 (download), A1-14 (formato)
//
// SITUAÇÃO: escrito a partir da documentação oficial lida em 30/12/2026 e testado com avisos
// simulados. Ainda não recebeu um aviso real da Meta.

import { Falha, falha, registrarOcorrencia } from '../../erros.js';
import { hex, iguaisSeguro } from '../../base/comum.js';
import { limpar, mesmoTelefone, soDigitos } from '../../base/texto.js';
import { LIMITE_BYTES } from './a2-arquivo.js';
import { receberComprovante, receberNota } from './fluxo.js';
import { lerAjustes } from '../d-acesso/d2-ajustes.js';

export const VERSAO_API_PADRAO = 'v23.0';
const TIPOS_DE_MIDIA = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const HOSTS_DA_META = /(^|\.)(facebook\.com|fbsbx\.com|fbcdn\.net|whatsapp\.net|whatsapp\.com)$/;

// Passo 1 da Meta: ao cadastrar o endereço, ela faz um GET e espera o "desafio" de volta.
export function responderVerificacao(amb, url) {
  const esperado = amb.config && amb.config.WHATSAPP_TOKEN_VERIFICACAO;
  if (!esperado) falha('A1-12', 'WHATSAPP_TOKEN_VERIFICACAO');
  const p = url.searchParams;
  if (p.get('hub.mode') !== 'subscribe' || !iguaisSeguro(p.get('hub.verify_token') || '', esperado)) falha('A1-10');
  return p.get('hub.challenge') || '';
}

export async function assinaturaConfere(corpoBytes, cabecalho, segredo) {
  if (!cabecalho || !cabecalho.startsWith('sha256=')) return false;
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const esperado = hex(await crypto.subtle.sign('HMAC', chave, corpoBytes));
  return iguaisSeguro(cabecalho.slice(7).toLowerCase(), esperado);
}

// Do aviso bruto, tira só as mensagens aceitas, já em formato simples.
export function escolherMensagens(aviso, ajustes) {
  if (!aviso || aviso.object !== 'whatsapp_business_account' || !Array.isArray(aviso.entry)) throw new Falha('A1-14');
  const aceitas = [];
  const w = ajustes.whatsapp || {};
  for (const entrada of aviso.entry) {
    for (const mudanca of entrada.changes || []) {
      const v = mudanca.value || {};
      let lista = [];
      if (mudanca.field === 'messages') {
        lista = (v.messages || []).filter((m) => !m.group_id && (w.remetentes || []).some((r) => mesmoTelefone(r, m.from)))
          .map((m) => ({ m, remetente: soDigitos(m.from), via: 'mensagem' }));
      } else if (mudanca.field === 'smb_message_echoes') {
        lista = (v.message_echoes || []).filter((m) => w.numero_dona && mesmoTelefone(w.numero_dona, m.to))
          .map((m) => ({ m, remetente: 'aplicativo do escritório', via: 'eco' }));
      }
      for (const { m, remetente, via } of lista) {
        if (!m.id) continue;
        const base = { id: m.id, remetente, via, quando: m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : null };
        if (m.type === 'text' && m.text && m.text.body) {
          aceitas.push({ ...base, tipo: 'texto', texto: limpar(m.text.body, 500) });
        } else if ((m.type === 'image' && m.image) || (m.type === 'document' && m.document)) {
          const midia = m.image || m.document;
          const mime = String(midia.mime_type || '').split(';')[0].trim().toLowerCase();
          if (!TIPOS_DE_MIDIA.includes(mime)) continue;
          aceitas.push({ ...base, tipo: 'arquivo', midia: { id: midia.id, url: midia.url || null, mime, nome: limpar(midia.filename, 120) }, legenda: limpar(midia.caption, 300) });
        }
      }
    }
  }
  return aceitas;
}

// Baixa a mídia: consulta o endereço pelo id (ele vale 5 minutos) e baixa com o token.
export async function baixarMidia(amb, midia) {
  const token = amb.config && amb.config.WHATSAPP_TOKEN_ACESSO;
  if (!token) falha('A1-12', 'WHATSAPP_TOKEN_ACESSO');
  const versao = (amb.config && amb.config.WHATSAPP_VERSAO_API) || VERSAO_API_PADRAO;
  const buscar = amb.buscar || fetch;
  const cabecalhos = { Authorization: `Bearer ${token}` };

  const tentar = async (url) => {
    let host;
    try { host = new URL(url).hostname; } catch (_) { return null; }
    if (!HOSTS_DA_META.test(host)) return null; // nunca baixa de endereço fora da Meta
    const r = await buscar(url, { headers: cabecalhos });
    if (!r.ok) return null;
    const tamanho = Number(r.headers.get('Content-Length') || 0);
    if (tamanho > LIMITE_BYTES) falha('A2-01', `${tamanho} bytes`);
    return new Uint8Array(await r.arrayBuffer());
  };

  let bytes = midia.url ? await tentar(midia.url) : null;
  if (!bytes) {
    const r = await buscar(`https://graph.facebook.com/${versao}/${encodeURIComponent(midia.id)}`, { headers: cabecalhos });
    if (!r.ok) falha('A1-13', `consulta da mídia: HTTP ${r.status}`);
    const dados = await r.json().catch(() => null);
    bytes = dados && dados.url ? await tentar(dados.url) : null;
  }
  if (!bytes) falha('A1-13', 'download recusado');
  return bytes;
}

async function processarMensagem(amb, msg) {
  if (msg.tipo === 'texto') {
    return receberNota(amb, { texto: msg.texto, origem: 'whatsapp', remetente: msg.remetente, origem_ref: msg.id });
  }
  const bytes = await baixarMidia(amb, msg.midia);
  return receberComprovante(amb, {
    bytes, nome: msg.midia.nome || 'whatsapp', origem: 'whatsapp', remetente: msg.remetente,
    origem_ref: msg.id, legenda: msg.legenda, descartarSeNaoForComprovante: true,
  });
}

// Cada mensagem aceita vira um registro em "entradas" (id = id da mensagem no WhatsApp).
// Se a Meta repetir o aviso, a segunda cópia encontra o registro e é ignorada.
async function tratarMensagem(amb, msg) {
  const agora = amb.agora().toISOString();
  const registro = { id: msg.id, criado_em: agora, estado: 'recebida', mensagem: msg, lancamento_id: null, codigo: null };
  if (!(await amb.gaveta.criar('entradas', registro))) return { repetida: true };
  return concluirEntrada(amb, registro);
}

async function concluirEntrada(amb, registro) {
  try {
    const r = await processarMensagem(amb, registro.mensagem);
    registro.estado = r.descartado ? 'descartada' : 'lancada';
    registro.lancamento_id = r.lancamento ? r.lancamento.id : null;
    registro.codigo = r.descartado ? r.motivo : null;
  } catch (e) {
    registro.estado = 'erro';
    registro.codigo = e instanceof Falha ? e.codigo : 'Z0-01';
    await registrarOcorrencia(amb, e, `mensagem do WhatsApp ${registro.id}`);
  }
  await amb.gaveta.gravar('entradas', registro);
  return registro;
}

// Tenta de novo uma entrada que deu erro (por exemplo, download que falhou). A mídia fica 7 dias na Meta.
export async function reprocessarEntrada(amb, id) {
  const registro = await amb.gaveta.ler('entradas', id);
  if (!registro || registro.estado !== 'erro') return registro;
  amb.quem = amb.quem || 'WhatsApp';
  return concluirEntrada(amb, registro);
}

// Passo 2 da Meta: os avisos (POST). Responde logo e processa em seguida.
export async function receberAviso(amb, req) {
  const segredo = amb.config && amb.config.WHATSAPP_SEGREDO_APP;
  if (!segredo) falha('A1-12', 'WHATSAPP_SEGREDO_APP');
  const corpo = new Uint8Array(await req.arrayBuffer());
  if (!(await assinaturaConfere(corpo, req.headers.get('X-Hub-Signature-256'), segredo))) falha('A1-11');
  let aviso;
  try { aviso = JSON.parse(new TextDecoder().decode(corpo)); } catch (_) { falha('A1-14', 'não é JSON'); }

  const ajustes = await lerAjustes(amb);
  const mensagens = escolherMensagens(aviso, ajustes);
  amb.quem = 'WhatsApp';
  const trabalho = (async () => {
    for (const msg of mensagens) await tratarMensagem(amb, msg);
  })();
  if (amb.depois) amb.depois(trabalho); else await trabalho;
  return { aceitas: mensagens.length };
}
