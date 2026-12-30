// BASE — Peças pequenas usadas por várias etapas: ids, histórico e bytes.

// Id curto e único: prefixo + data/hora (até o milésimo) + ordem + sorteio.
// Ex.: lan_20261230T182015123_00k3f9a1c
// A "ordem" garante que dois registros criados no mesmo milésimo fiquem na ordem em que foram criados.
let ordem = 0;
export function novoId(prefixo, agora) {
  const sorteio = new Uint8Array(4);
  crypto.getRandomValues(sorteio);
  const s = [...sorteio].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 6);
  const t = (agora || new Date()).toISOString().replace(/[-:.Z]/g, '').slice(0, 18);
  ordem = (ordem + 1) % 46656;
  return `${prefixo}_${t}_${ordem.toString(36).padStart(3, '0')}${s}`;
}

// HISTÓRICO: quem fez o quê e quando. Toda alteração de dinheiro passa por aqui.
export async function registrarHistorico(amb, { acao, alvo_tipo, alvo_id, detalhes }) {
  const agora = amb.agora();
  await amb.gaveta.gravar('historico', {
    id: novoId('his', agora),
    criado_em: agora.toISOString(),
    quem: amb.quem || 'sistema',
    acao,
    alvo_tipo,
    alvo_id,
    detalhes: detalhes || null,
  });
}

export async function sha256Hex(bytes) {
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function paraBase64(bytes) {
  let bin = '';
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function hex(bytes) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Comparação que não revela, pelo tempo de resposta, onde os textos diferem.
export function iguaisSeguro(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let dif = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) dif |= (x[i] || 0) ^ (y[i] || 0);
  return dif === 0;
}
