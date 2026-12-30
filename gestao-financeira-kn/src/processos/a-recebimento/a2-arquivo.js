// PROCESSO A — RECEBIMENTO · ETAPA A2 — ARQUIVO
// Recebe os bytes do comprovante, confere tamanho e tipo (pelo conteúdo, não pelo nome)
// e guarda no banco. Devolve a "ficha" do arquivo.
//
// Entra: bytes + nome            Sai: { id, tipo, nome, tamanho, sha256, lancamento_id }
// Erros desta etapa: A2-01 (grande demais), A2-02 (tipo não aceito), A2-03 (não encontrado), A2-04 (vazio)

import { falha } from '../../erros.js';
import { novoId, sha256Hex } from '../../base/comum.js';
import { limpar } from '../../base/texto.js';

export const LIMITE_BYTES = 8 * 1024 * 1024;

// Descobre o tipo pelos primeiros bytes do arquivo.
export function tipoPeloConteudo(bytes) {
  const b = bytes;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

export async function guardarArquivo(amb, { bytes, nome }) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (u8.length === 0) falha('A2-04');
  if (u8.length > LIMITE_BYTES) falha('A2-01', `${u8.length} bytes`);
  const tipo = tipoPeloConteudo(u8);
  if (!tipo) falha('A2-02', limpar(nome, 80));

  const sha256 = await sha256Hex(u8);
  // O mesmo arquivo, enviado duas vezes, não é guardado de novo.
  const iguais = await amb.gaveta.listar('arquivos', { sha256 });
  if (iguais.length) return { ...iguais[0], repetido: true };

  const agora = amb.agora();
  const ficha = {
    id: novoId('arq', agora),
    criado_em: agora.toISOString(),
    tipo,
    nome: limpar(nome, 120) || 'comprovante',
    tamanho: u8.length,
    sha256,
    lancamento_id: null,
  };
  await amb.gaveta.gravarBlob(ficha.id, u8);
  await amb.gaveta.gravar('arquivos', ficha);
  return { ...ficha, repetido: false };
}

export async function lerArquivo(amb, id) {
  const ficha = await amb.gaveta.ler('arquivos', id);
  if (!ficha) falha('A2-03', id);
  const bytes = await amb.gaveta.lerBlob(id);
  if (!bytes) falha('A2-03', id + ' (sem conteúdo)');
  return { ficha, bytes };
}

export async function ligarArquivoAoLancamento(amb, arquivoId, lancamentoId) {
  const ficha = await amb.gaveta.ler('arquivos', arquivoId);
  if (!ficha) return;
  ficha.lancamento_id = lancamentoId;
  await amb.gaveta.gravar('arquivos', ficha);
}

export async function apagarArquivo(amb, id) {
  await amb.gaveta.apagarBlob(id);
  await amb.gaveta.apagar('arquivos', id);
}
