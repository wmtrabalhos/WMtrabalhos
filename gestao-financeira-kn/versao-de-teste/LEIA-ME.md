# Versão de teste (abre direto no Claude)

É a **mesma ferramenta** — as mesmas etapas de `src/` e as mesmas telas de `public/` — montada para
abrir como uma página privada na conta do Claude de quem vai testar, sem hospedagem e sem chave de API.

Só três coisas mudam em relação à ferramenta hospedada, e cada uma está em um arquivo desta pasta:

| O que muda | Na ferramenta hospedada | Na versão de teste | Arquivo |
|---|---|---|---|
| Onde roda o “servidor” | Na hospedagem (Cloudflare) | Dentro da própria página | `iniciar.js` |
| Onde ficam os dados | Banco D1 da hospedagem | Banco e guarda de arquivos do próprio artefato | `gaveta-espelhada.js` |
| Quem lê o comprovante (etapa A3) | API da Anthropic, com chave | O Claude da conta de quem está usando a página | `leitor-pagina.js` |

Outras diferenças:

- **Não há senha** (etapa D1): quem pode abrir o artefato pode usar. Os dados só são lidos e gravados pelo dono e por quem ele convidar como Editor.
- **PDF vira imagem** antes de entrar (`pdf-para-imagem.js`), porque a leitura pela página só aceita imagem. Na ferramenta hospedada o PDF é lido direto.
- **Não há WhatsApp**: os comprovantes entram pelo botão “Enviar comprovante” ou à mão.

## Códigos de erro nesta versão

Os códigos são os mesmos. Dois grupos nascem em arquivos diferentes:

| Código | Na versão de teste quer dizer | Onde mexer |
|---|---|---|
| A3-01 | A página não pode usar o Claude ou não pode enviar imagens | `leitor-pagina.js` |
| A3-02 | A leitura falhou, foi recusada, ou o PDF não pôde ser convertido em imagem | `leitor-pagina.js`, `pdf-para-imagem.js` |
| A3-03 | A resposta não veio no formato pedido | `leitor-pagina.js` |
| A3-05 | A pessoa não autorizou a página a usar o Claude | — (autorizar quando a página pedir) |
| A3-06 | Limite de uso do Claude atingido | — (esperar e tentar de novo) |
| Z1-01 | O banco do artefato não gravou | `gaveta-espelhada.js` |

Em todos os casos de A3, o comprovante **não se perde**: entra em amarelo para preencher à mão.

## Montar e conferir

```bash
npm run teste:montar      # junta tudo em versao-de-teste/saida/ (é o que se publica)
npm run teste:conferir    # abre a página montada num navegador, com um "Claude" de mentira
```

A página precisa destas permissões no artefato: banco (`db`, leitura e gravação só para dono e
editores), guarda de arquivos (`assets`) e perguntas ao Claude com imagem (`sample` com `images`).

## O que foi e o que não foi verificado (30/12/2026)

- **Verificado** (`npm run teste:conferir`, 6 verificações): a página abre sem senha; ajustes, clientes
  e lançamentos são gravados; foto de comprovante é lida e entra em amarelo; confirmar deixa verde; PDF
  vira imagem; depois de recarregar, tudo volta, inclusive a imagem do comprovante.
- **Como foi verificado:** com um substituto do Claude escrito a partir do contrato documentado dos
  artefatos. Isso confere o encaixe das peças, **não** o comportamento do Claude de verdade.
- **Não verificado:** a página rodando dentro do Claude (guarda real dos dados, pedido de autorização,
  qualidade da leitura de comprovantes reais, carregamento da biblioteca de PDF). O primeiro uso real é o teste.

## Cuidados

- Os comprovantes enviados ficam guardados no artefato e são mostrados ao Claude para leitura. Mantenha o artefato **privado**.
- É uma versão para experimentar. O banco do artefato tem limites (25 mil registros, 100 MB) e não tem cópia de segurança: a ferramenta definitiva é a hospedada (ver `docs/PUBLICACAO.md`).
