# Publicação — como colocar a ferramenta no ar

> **Situação em 31/12/2026:** a ferramenta roda e foi testada no computador (`wrangler dev`, que usa o
> mesmo motor e o mesmo tipo de banco do Cloudflare). O contratante decidiu a hospedagem: **Cloudflare, na
> conta dele, num endereço de teste próprio**. O pacote foi ensaiado (`wrangler deploy --dry-run`: monta e
> reconhece o banco e as telas), mas **a publicação ainda não foi executada**: falta o token de acesso à
> conta chegar à sessão que publica. O endereço e o número da conta não ficam escritos aqui porque este
> repositório é público.

São três ligações, independentes entre si. A ferramenta funciona com a primeira; as outras duas
acrescentam a leitura automática e a entrada pelo WhatsApp.

| # | Ligação | Para quê | Sem ela |
|---|---|---|---|
| 1 | Hospedagem (Cloudflare) | A ferramenta ter um endereço na internet | Não há ferramenta no ar |
| 2 | Chave de leitura (Anthropic) | Ler valor, data e nomes do comprovante | O comprovante entra em amarelo para preencher à mão (erro A3-01) |
| 3 | WhatsApp (Meta) | Receber comprovantes pelo WhatsApp | Os comprovantes entram pelo botão “Enviar comprovante” |

A hospedagem em Cloudflare é a que está preparada no código. O programa foi escrito de forma que só
dois arquivos conhecem o Cloudflare (`src/worker.js` e `src/base/gaveta-d1.js`); trocar de hospedagem
é reescrever esses dois.

---

## 1. Hospedagem (Cloudflare Workers + banco D1)

No computador de quem vai publicar, com Node.js 22 ou mais novo:

```bash
cd gestao-financeira-kn
npm install
npm run testar                  # confere que está tudo certo antes de publicar

npx wrangler login              # abre o navegador para entrar na conta Cloudflare
npx wrangler deploy             # publica; na primeira vez cria o banco "gestao-financeira-kn"
```

O `deploy` mostra o endereço (algo como `https://gestao-financeira-kn.<conta>.workers.dev`).
As tabelas do banco são criadas sozinhas no primeiro acesso.

Depois, defina a chave que protege o primeiro acesso (invente uma frase longa; ela é usada uma vez):

```bash
npx wrangler secret put CHAVE_INSTALACAO
```

Abra o endereço, preencha **Primeiro acesso** com essa chave e crie a senha. Em seguida vá em
**Ajustes** e cadastre o nome do escritório e as **contas que recebem os pagamentos**.

**Se o `deploy` reclamar do banco** (versões antigas do wrangler não criam sozinhas): rode
`npx wrangler d1 create gestao-financeira-kn`, copie o `database_id` que ele mostrar para dentro de
`wrangler.jsonc` (na linha do `d1_databases`) e rode o `deploy` de novo.

**Endereço próprio** (ex.: `financeiro.escritorio.com.br`): no painel do Cloudflare, em Workers →
gestao-financeira-kn → Settings → Domains & Routes. O domínio precisa estar nessa mesma conta Cloudflare;
o Cloudflare cria o registro de DNS e o certificado sozinho. Não funciona se já existir um registro CNAME
com esse nome.

### Publicar sem abrir o navegador (com token)

É o caminho para publicar de uma sessão de nuvem ou de um servidor, onde não há `wrangler login`.

1. No painel do Cloudflare: **Manage Account → Account API Tokens → Create Token**, modelo
   **Edit Cloudflare Workers**, mais a permissão **Account → D1 → Edit**; em recursos, a conta e a zona
   do domínio. (O modelo não inclui o banco D1; por isso a permissão a mais.)
2. Com o token e o número da conta (aparece no endereço do painel, `dash.cloudflare.com/<número>/home`):

```bash
export CLOUDFLARE_ACCOUNT_ID=<número da conta>
export CLOUDFLARE_API_TOKEN=<token>            # nunca escrever o token em arquivo do repositório
npx wrangler deploy --domain <endereço próprio>
npx wrangler secret put CHAVE_INSTALACAO       # pede o valor; ele é usado uma única vez, no primeiro acesso
```

Numa sessão de nuvem do Claude, o token não vai em variável: é salvo nas configurações do ambiente, em
**Network secrets**, para o endereço `api.cloudflare.com` (cabeçalho `Authorization`, prefixo `Bearer`).

### Instalar no celular

Com a ferramenta no ar (endereço com https), ela pode ficar na tela inicial do celular e abrir em tela cheia:

- **Android (Chrome):** abra o endereço; na tela de entrada ou em **Ajustes → Aplicativo no celular** aparece o
  botão “Instalar agora”. Se não aparecer: menu ⋮ → “Adicionar à tela inicial” (ou “Instalar aplicativo”).
- **iPhone (Safari):** abra o endereço no Safari → botão Compartilhar → “Adicionar à Tela de Início”.

O aplicativo é a mesma página: pede a mesma senha, mostra os mesmos dados e precisa de internet.

### Cópia de segurança

```bash
npx wrangler d1 export gestao-financeira-kn --remote --output copia-AAAA-MM-DD.sql
```

O arquivo contém todos os dados (inclusive os comprovantes). Guarde em lugar seguro.

### Esqueci a senha

```bash
npx wrangler d1 execute gestao-financeira-kn --remote --command "DELETE FROM ajustes WHERE id = 'acesso'; DELETE FROM sessoes;"
```

A ferramenta volta ao **Primeiro acesso** (pede a `CHAVE_INSTALACAO` de novo). Lançamentos, clientes e
saídas continuam como estavam.

---

## 2. Leitura automática (API da Anthropic)

1. Crie uma conta em `platform.claude.com`, coloque crédito e gere uma chave de API.
2. Grave a chave na hospedagem (ela não fica no código nem no repositório):

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

A partir daí, cada comprovante enviado é lido e chega em amarelo já preenchido.

### Modelo e custo — decisão em aberto

O modelo padrão é o `claude-opus-5-6` (definido em `a3-leitor-claude.js`). Para trocar, não é preciso
mexer no código: defina a variável `MODELO_LEITURA` no `wrangler.jsonc` (bloco `"vars"`) ou no painel.

Preços de tabela por milhão de tokens (entrada / saída), conforme referência de 10/12/2026 — confira o valor vigente no site da Anthropic antes de decidir:

| Modelo | Preço | Observação |
|---|---|---|
| `claude-opus-5-6` (padrão) | US$ 4 / US$ 20 | Exige retenção de dados de 30 dias na conta da Anthropic |
| `claude-sonnet-5-6` | US$ 2 / US$ 10 | |
| `claude-haiku-5-5` | US$ 0,10 / US$ 0,50 | O mais barato |

**Estimativa, não medição:** um comprovante consome na ordem de 2 a 3 mil tokens de entrada e até 1 mil
de saída. No modelo padrão isso dá na ordem de 3 a 5 centavos de dólar por comprovante; no mais barato,
uma fração de centavo. O custo real só será conhecido depois dos primeiros comprovantes reais — o
consumo aparece no painel da Anthropic.

**O que precisa ser decidido por quem contrata:** qual modelo usar. Os comprovantes contêm nome e parte
do CPF de clientes do escritório; o modelo padrão exige que a conta aceite retenção de 30 dias. Antes de
ir para produção, vale testar a qualidade da leitura do modelo mais barato com comprovantes reais.

---

## 3. WhatsApp (API oficial da Meta)

O que pode e o que não pode está no relatório `reports/WhatsApp Business API limites e possibilidades.md`,
na raiz deste repositório. Resumo do que importa aqui:

- **Grupo de WhatsApp não serve**: a API oficial não entrega mensagens de grupos comuns.
- **Caminho B — número dedicado** (o mais simples): um número só da ferramenta, ligado à API. A secretária
  e as advogadas **encaminham** os comprovantes para esse número.
- **Caminho A — coexistência**: o número atual do escritório continua no aplicativo e também é ligado à
  API. Exige um parceiro da Meta (Solution Partner ou Tech Provider). A ferramenta lê só o que o
  escritório enviar **para o número da dona**.

Depois de escolher o caminho e criar o aplicativo na Meta:

```bash
npx wrangler secret put WHATSAPP_TOKEN_VERIFICACAO   # um texto que você inventa
npx wrangler secret put WHATSAPP_SEGREDO_APP         # "App Secret" do aplicativo na Meta
npx wrangler secret put WHATSAPP_TOKEN_ACESSO        # token de acesso (para baixar as mídias)
```

No painel da Meta (WhatsApp → Configuration → Webhook):

- **Callback URL:** `https://SEU-ENDERECO/webhook/whatsapp`
- **Verify token:** o mesmo texto de `WHATSAPP_TOKEN_VERIFICACAO`
- **Campos assinados:** `messages` (caminho B) e também `smb_message_echoes` (caminho A)

Na ferramenta, em **Ajustes → WhatsApp**, cadastre os números de quem pode mandar comprovantes
(caminho B) ou o número da dona (caminho A).

**Não testado na prática.** A entrada pelo WhatsApp foi escrita a partir da documentação oficial e
testada com avisos simulados. Antes de confiar nela, faça os testes listados no relatório (são dez) —
principalmente: receber uma imagem, receber um PDF, repetição do mesmo aviso e mídia com legenda.
A versão da API usada nos endereços (`v23.0`) é um palpite configurável: confira a versão vigente no
painel da Meta e, se for outra, defina `WHATSAPP_VERSAO_API`.

---

## Testar no computador, sem publicar nada

```bash
npm install
printf 'LEITOR=simulado\nCHAVE_INSTALACAO=chave-de-teste-local\n' > .dev.vars
npm run rodar            # abre em http://localhost:8787
```

Com `LEITOR=simulado` a ferramenta **não lê de verdade**: ela devolve os dados embutidos nos
comprovantes fictícios de `testes/amostras/`. Serve para experimentar as telas e as cores.
Para testar a leitura real no computador, troque a linha `LEITOR=simulado` por
`ANTHROPIC_API_KEY=sua-chave` no arquivo `.dev.vars` (esse arquivo nunca vai para o repositório).

O teste de ponta a ponta (`npm run testar:navegador`, com o `npm run rodar` ligado em outra janela)
precisa do Playwright instalado na máquina e do banco local vazio (apague a pasta `.wrangler` antes).

---

## Adaptar para o escritório (depois do teste)

A versão de teste e a versão do escritório são **a mesma ferramenta**; o que muda é a instalação:

1. Publicar de novo numa conta de hospedagem do escritório (passo 1), com banco próprio e vazio.
2. Gravar os segredos do escritório (chave de instalação, chave de leitura e, se for o caso, WhatsApp).
3. A dona faz o **Primeiro acesso** e cria a senha dela.
4. Em **Ajustes**: nome do escritório, as contas que recebem os pagamentos e o prazo do alerta.
5. Cadastrar os clientes com o valor combinado.

Os dados usados no teste não são levados para a instalação do escritório.

## Antes de usar com dados reais

- Definir o modelo de leitura e aceitar (ou não) a retenção de 30 dias — ver acima.
- Fazer a cópia de segurança periódica (comando acima); não há cópia automática configurada.
- A ferramenta guarda comprovantes com dados pessoais de clientes: o endereço e a senha devem ficar só com quem usa.
- O acesso é de uma pessoa só. Para mais pessoas, é preciso evoluir a etapa D1 (ver o mapa das etapas).
