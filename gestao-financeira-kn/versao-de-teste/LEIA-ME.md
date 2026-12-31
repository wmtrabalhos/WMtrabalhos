# Versão de teste (abre direto no Claude)

É a **mesma ferramenta** — as mesmas etapas de `src/` e as mesmas telas de `public/` — montada para
abrir como uma página privada na conta do Claude de quem vai testar, sem hospedagem e sem chave de API.

Só quatro coisas mudam em relação à ferramenta hospedada, e cada uma está em um arquivo desta pasta:

| O que muda | Na ferramenta hospedada | Na versão de teste | Arquivo |
|---|---|---|---|
| Onde roda o “servidor” | Na hospedagem (Cloudflare) | Dentro da própria página | `iniciar.js` |
| Onde ficam os dados | Banco D1 da hospedagem | Banco e guarda de arquivos do próprio artefato | `gaveta-espelhada.js` |
| Quem lê o comprovante (etapa A3) | API da Anthropic, com chave | O Claude da conta de quem está usando a página | `leitor-pagina.js` |
| Como o recibo é entregue (etapa A8) | Download do navegador e impressão | Recurso de downloads do artefato (o Claude pede a confirmação de quem usa); **sem impressão** | `iniciar.js` (`usarSalvar`) |

Outras diferenças:

- **Não há senha** (etapa D1): quem pode abrir o artefato pode usar. Os dados só são lidos e gravados pelo dono e por quem ele convidar como Editor.
- **PDF vira imagem** antes de entrar (`pdf-para-imagem.js`), porque a leitura pela página só aceita imagem. Na ferramenta hospedada o PDF é lido direto.
- **Não há WhatsApp**: os comprovantes entram pelo botão “Enviar comprovante”, à mão ou pela conversa com o Claude (ver abaixo).

## Entrada pela conversa (enquanto o WhatsApp não está ligado)

Na fase de teste, quem testa faz o papel da dona do escritório. O comprovante que essa pessoa manda
na conversa com o Claude faz o papel do WhatsApp: entra em **amarelo** no painel dela, para ela
confirmar ou negar. Na tela, em “Como chegou”, aparece “Recebido pelo WhatsApp”, como vai aparecer
para o escritório. Por dentro, o lançamento guarda a origem `conversa`, para dar para separar do WhatsApp de verdade.

Como é feito, a cada comprovante recebido na conversa:

1. O Claude lê o comprovante (etapa A3) e monta a leitura no formato do `ESQUEMA` de `src/processos/a-recebimento/a3-leitura.js`.
2. O Claude busca o que já está guardado no artefato (clientes, lançamentos, arquivos, ajustes).
3. `ferramentas/entrada-pela-conversa.js` passa o comprovante pelas mesmas etapas da ferramenta
   (A2 arquivo, A4 conferência, A5 vínculo, A6 hipótese) em cima desses dados e devolve a lista do que gravar.
   Por isso valem as mesmas regras: o mesmo arquivo não é lançado duas vezes, o favorecido é conferido
   com as contas dos Ajustes e o cliente é sugerido pelo pagador.
4. O Claude guarda a imagem e grava a lista no banco do artefato. A pessoa recarrega a página e o lançamento está lá.

A decisão (confirmar ou negar) nunca é feita por aqui: é sempre da pessoa, no painel.
A imagem, a leitura e a lista de gravações têm dados pessoais e **não entram no repositório**.

Se o problema apareceu num lançamento que chegou pela conversa, olhe primeiro `ferramentas/entrada-pela-conversa.js`
(teste: `testes/entrada-pela-conversa.test.js`).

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

Dentro do Claude também não existe “Instalar no celular”: isso é da versão hospedada.

A página precisa destas permissões no artefato: banco (`db`, leitura e gravação só para dono e
editores), guarda de arquivos (`assets`), perguntas ao Claude com imagem (`sample` com `images`) e
downloads (`downloads`, para entregar o recibo). Sem a de downloads, a página funciona e só os botões
“Baixar PDF” e “Baixar imagem” deixam de aparecer.

## O que foi e o que não foi verificado (30/12/2026)

- **Verificado** (`npm run teste:conferir`, 11 verificações): a página abre sem senha; cada campo dos
  ajustes se grava sozinho e continua lá depois de trocar de aba; clientes e lançamentos são gravados;
  foto de comprovante é lida e entra em amarelo; confirmar deixa verde; PDF vira imagem; depois de
  recarregar, tudo volta, inclusive a imagem do comprovante; o cronômetro anda sozinho; o recibo é
  emitido, copiado e entregue em PDF e em imagem; negar um pagamento por dentro da ficha do cliente
  atualiza a ficha; o cronômetro zera no clique em Confirmar (e no lançamento à mão já confirmado).
- **Como foi verificado:** com um substituto do Claude escrito a partir do contrato documentado dos
  artefatos. Isso confere o encaixe das peças, **não** o comportamento do Claude de verdade.
- **Não verificado por quem desenvolve:** a página rodando dentro do Claude (guarda real dos dados,
  pedido de autorização, qualidade da leitura de comprovantes reais, carregamento da biblioteca de PDF,
  download do recibo e cópia da imagem). O uso real pelo contratante é o teste — foi dele que saíram os
  ajustes de 30/12/2026 registrados em `docs/REGISTRO-DE-DESENVOLVIMENTO.md`.

## Cuidados

- Os comprovantes enviados ficam guardados no artefato e são mostrados ao Claude para leitura. Mantenha o artefato **privado**.
- É uma versão para experimentar. O banco do artefato tem limites (25 mil registros, 100 MB) e não tem cópia de segurança: a ferramenta definitiva é a hospedada (ver `docs/PUBLICACAO.md`).
