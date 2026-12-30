// PONTO DE ENTRADA NO CLOUDFLARE
// Monta o "ambiente" (banco, leitor, relógio, configuração) e entrega o pedido ao roteador.
// As telas (pasta public/) são servidas direto pelo Cloudflare; só /api e /webhook passam por aqui.
//
// Configuração (wrangler.jsonc e segredos):
//   DB                   banco D1 (criado sozinho na primeira publicação)
//   CHAVE_INSTALACAO     segredo usado uma única vez, para criar a senha
//   ANTHROPIC_API_KEY    segredo da leitura automática        (etapa A3)
//   MODELO_LEITURA       opcional                             (etapa A3)
//   WHATSAPP_*           segredos do WhatsApp                 (etapa A1)
//   LEITOR=simulado      só no computador de quem testa (.dev.vars)

import { rotear } from './roteador.js';
import { criarGavetaD1 } from './base/gaveta-d1.js';
import { criarLeitorClaude } from './processos/a-recebimento/a3-leitor-claude.js';
import { criarLeitorSimulado } from './processos/a-recebimento/a3-leitor-simulado.js';

function escolherLeitor(env) {
  if (env.LEITOR === 'simulado') return criarLeitorSimulado();
  return criarLeitorClaude({ chave: env.ANTHROPIC_API_KEY, modelo: env.MODELO_LEITURA }); // null se não houver chave
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/webhook/')) {
      return env.ASSETS.fetch(req);
    }
    const amb = {
      gaveta: criarGavetaD1(env.DB),
      leitor: escolherLeitor(env),
      agora: () => new Date(),
      config: env,
      depois: (promessa) => ctx.waitUntil(promessa),
      quem: null,
    };
    return rotear(req, amb);
  },
};
