# Mapa das etapas

Este é o documento para abrir quando algo der erro ou quando for preciso mudar alguma coisa.
A ferramenta foi dividida em **4 processos** e cada processo em **etapas**. Cada etapa tem:

- **um arquivo próprio** no servidor (e, quando tem tela, um arquivo de tela);
- **códigos de erro próprios** (a letra e o primeiro número do código dizem a etapa);
- **um teste próprio**, que pode ser rodado sozinho.

## Como achar onde mexer

**Apareceu um erro?** Pegue o código (ex.: `A3-02`). `A3` é a etapa. Ache a etapa abaixo: lá estão o
arquivo, o que costuma causar e como testar depois de corrigir. A lista completa de códigos está em
[CODIGOS-DE-ERRO.md](CODIGOS-DE-ERRO.md).

**Quer mudar um comportamento?** Ache a etapa pelo assunto na tabela abaixo e leia o item
“Para mudar” da etapa.

**Depois de mexer:** rode `npm run testar` e anote a mudança em
[REGISTRO-DE-DESENVOLVIMENTO.md](REGISTRO-DE-DESENVOLVIMENTO.md), na seção da etapa.

## Visão geral

```
PROCESSO A — RECEBIMENTO (o caminho de um comprovante)

 A1 Entrada ─► A2 Arquivo ─► A3 Leitura ─► A4 Conferência ─► A5 Vínculo ─► A6 Hipótese ─► A7 Decisão
 painel ou      guarda a      lê valor,     favorecido,      de qual       entra em       a dona confirma
 WhatsApp       foto/PDF      data, nomes   Pix, agendado    cliente é     AMARELO        (VERDE) ou nega
                                                                                          (VERMELHO)
                                                                                               │
                                                                    A8 Recibo ◄── só de pagamento VERDE
                                                                    numerado, em PDF, imagem ou texto

PROCESSO B — CLIENTES          PROCESSO C — CAIXA            PROCESSO D — ACESSO
 B1 Ficha                       C1 Saídas                     D1 Senha, sessão, aparelhos
 B2 Saldo                       C2 Balanço do mês e painel    D2 Ajustes do escritório
 B3 Contador e alerta

BASE (Z): Z0 roteador (liga cada pedido da tela à etapa certa) · Z1 banco de dados
```

| Assunto | Etapa | Arquivo do servidor | Arquivo da tela |
|---|---|---|---|
| Botão “Enviar comprovante”, lançamento à mão | A1 | `src/processos/a-recebimento/a1-entrada-painel.js` | `public/js/tela-lancamentos.js` |
| Comprovante chegando pelo WhatsApp | A1 | `src/processos/a-recebimento/a1-entrada-whatsapp.js` | `public/js/tela-ajustes.js` (bloco WhatsApp) |
| Tipos de arquivo aceitos, tamanho máximo | A2 | `src/processos/a-recebimento/a2-arquivo.js` | — |
| O que é lido do comprovante | A3 | `src/processos/a-recebimento/a3-leitura.js` e `a3-leitor-claude.js` | — |
| Avisos (outra conta, agendamento, código Pix) | A4 | `src/processos/a-recebimento/a4-conferencia.js` | — |
| Sugestão de cliente | A5 | `src/processos/a-recebimento/a5-vinculo.js` | — |
| Entrada em amarelo, comprovante repetido | A6 | `src/processos/a-recebimento/a6-hipotese.js` | `public/js/tela-lancamentos.js` |
| Confirmar, negar, reabrir, corrigir | A7 | `src/processos/a-recebimento/a7-decisao.js` | `public/js/tela-lancamentos.js` |
| Recibo do pagamento confirmado (número, texto, PDF, imagem) | A8 | `src/processos/a-recebimento/a8-recibo.js`, `src/base/extenso.js` | `public/js/tela-recibo.js` |
| Cadastro do cliente | B1 | `src/processos/b-clientes/b1-ficha.js` | `public/js/tela-clientes.js` |
| Quanto pagou, quanto falta | B2 | `src/processos/b-clientes/b2-saldo.js` | `public/js/tela-clientes.js` |
| Cronômetro desde a última confirmação de pagamento, alerta, vencimento | B3 | `src/processos/b-clientes/b3-contador.js` | `public/js/tela-clientes.js`; o relógio que anda está em `public/js/ui.js` (`tempoDesde`, `cronometro`) |
| Despesas do escritório | C1 | `src/processos/c-caixa/c1-saidas.js` | `public/js/tela-saidas.js` |
| Balanço do mês, tela inicial | C2 | `src/processos/c-caixa/c2-balanco.js` | `public/js/tela-painel.js` |
| Senha, sessão, bloqueio de aparelho | D1 | `src/processos/d-acesso/d1-acesso.js` | `public/js/app.js`, `tela-ajustes.js` |
| Nome do escritório, contas favorecidas, prazo do alerta, dados de quem assina o recibo | D2 | `src/processos/d-acesso/d2-ajustes.js` | `public/js/tela-ajustes.js` |
| Cores, cantos, animações, aparência | — | — | `public/estilo.css` |
| Instalar na tela inicial do celular (ícone, tela cheia, aviso “Sem internet”) | — | — | `public/js/instalar.js`, `public/manifest.webmanifest`, `public/sw.js`, ícones `public/icone-*.png` — ver “Telas” no fim |
| Textos e formatos (R$, datas, valor por extenso) | — | `src/base/dinheiro.js`, `src/base/datas.js`, `src/base/extenso.js` | `public/js/ui.js` |
| Janela que mostra dado antigo depois de uma alteração | — | — | `public/js/ui.js` (`abrirFolha`, `remontarFolhas`) e `ctx.atualizar` em `public/js/app.js` — ver “Telas” no fim |

O arquivo `src/processos/a-recebimento/fluxo.js` é o **fio do processo A**: ele chama as etapas A2 a A6
na ordem. É o melhor lugar para ler o caminho inteiro de um comprovante.

---

# Processo A — Recebimento

## A1 — Entrada (painel e WhatsApp)

**O que faz.** É a porta de entrada. São três portas:

1. **Enviar comprovante** (painel): a pessoa escolhe a foto ou o PDF na tela.
2. **Lançar à mão** (painel): pagamento em dinheiro ou sem comprovante. Como foi a própria dona que digitou, pode entrar já confirmado.
3. **WhatsApp**: a Meta avisa a ferramenta quando chega mensagem; a ferramenta baixa o arquivo e segue o mesmo caminho.

**Arquivos.** `a1-entrada-painel.js` (portas 1 e 2) e `a1-entrada-whatsapp.js` (porta 3).

**Regra de privacidade do WhatsApp.** Só é baixado e lido o que foi encaminhado de propósito:
mensagens enviadas **para o número da ferramenta** por um dos **remetentes autorizados** nos Ajustes ou,
em coexistência, mensagens que o aplicativo do escritório envia **para o número da dona**. Fotos e
documentos que os clientes mandam ao escritório nunca são lidos. Mensagens de grupo não chegam pela API oficial.

**Códigos.**

| Código | Quando |
|---|---|
| A1-01 | Pedido de envio sem arquivo |
| A1-02 | Lançamento à mão sem valor ou sem data |
| A1-10 | A Meta tentou verificar o endereço com o token errado |
| A1-11 | Aviso do WhatsApp sem assinatura válida (não veio da Meta, ou o segredo do app está errado) |
| A1-12 | Faltam as variáveis `WHATSAPP_*` na hospedagem |
| A1-13 | Não foi possível baixar a mídia (token vencido, mídia com mais de 7 dias, falha da Meta) |
| A1-14 | Aviso em formato diferente do documentado |

**Para mudar.**
- Quem pode mandar pelo WhatsApp: não é código, é a tela **Ajustes → WhatsApp**.
- Tipos de mensagem aceitos (hoje: imagem, documento PDF/imagem e texto): função `escolherMensagens`.
- Versão da API da Meta: variável `WHATSAPP_VERSAO_API` na hospedagem (padrão em `VERSAO_API_PADRAO`).
- Mensagem que deu erro (ex.: A1-13): em **Ajustes → WhatsApp → Mensagens recebidas** há o botão “Tentar de novo”.

**Teste.** `node --test testes/whatsapp.test.js` e, para o painel, `node --test testes/a-recebimento.test.js`.

**Situação.** Painel: testado de ponta a ponta no navegador. WhatsApp: testado com avisos simulados no
formato da documentação oficial; **ainda não recebeu um aviso real da Meta** (depende da conta do escritório).

## A2 — Arquivo

**O que faz.** Confere o arquivo e guarda no banco. O tipo é descoberto pelo **conteúdo** (os primeiros
bytes), não pelo nome — um arquivo renomeado para `.jpg` não passa. O mesmo arquivo enviado duas vezes
é guardado uma vez só.

**Arquivo.** `a2-arquivo.js`. Aceita JPG, PNG, WebP e PDF, até 8 MB.

**Códigos.** A2-01 (grande demais) · A2-02 (tipo não aceito) · A2-03 (comprovante não encontrado no banco) · A2-04 (arquivo vazio).

**Para mudar.** Limite de tamanho: `LIMITE_BYTES`. Novo tipo de arquivo: função `tipoPeloConteudo`
(e conferir se o leitor da etapa A3 aceita o tipo). No celular, fotos grandes são reduzidas antes do
envio — isso está em `public/js/tela-lancamentos.js`, função `reduzirImagem`.

**Teste.** `node --test --test-name-pattern="A2" testes/a-recebimento.test.js`

## A3 — Leitura

**O que faz.** Transforma o comprovante em campos: valor, data e hora do pagamento, quem pagou, quem
recebeu, código da transação, se é agendamento. A leitura é feita pelo Claude (API da Anthropic); esta
etapa só **transcreve** — não decide nada.

**Arquivos.**
- `a3-leitura.js` — as instruções dadas ao leitor (`INSTRUCOES`), o formato da resposta (`ESQUEMA`) e a arrumação do que volta (`arrumarLeitura`: valor em centavos, data conferida, CPF mascarado).
- `a3-leitor-claude.js` — a chamada ao Claude. Usa a chave `ANTHROPIC_API_KEY` e o modelo de `MODELO_LEITURA`.
- `a3-leitor-simulado.js` — leitor de mentira, só para testes (`LEITOR=simulado`).

**Regra de ouro.** Se a leitura falhar, o comprovante **não se perde**: entra em amarelo com o aviso
“não foi lido automaticamente (erro A3-xx)”, e a dona pode preencher à mão ou clicar em “Ler de novo”.

**Códigos.**

| Código | Quando |
|---|---|
| A3-01 | Não há chave de leitura configurada |
| A3-02 | O serviço de leitura não respondeu |
| A3-03 | A resposta voltou fora do formato pedido |
| A3-05 | A chave foi recusada (inválida, revogada ou sem crédito) |
| A3-06 | Muitas leituras ao mesmo tempo (limite de uso) |

**Para mudar.**
- Ler um campo novo: acrescente em `ESQUEMA` **e** em `INSTRUCOES` **e** em `arrumarLeitura` (os três juntos).
- O leitor erra um tipo de comprovante: ajuste o texto de `INSTRUCOES`.
- Trocar o modelo: variável `MODELO_LEITURA` na hospedagem, sem mexer no código.
- Dados que nunca são transcritos: agência, conta e chave Pix (está nas instruções). CPF completo nunca é guardado.

**Teste.** `node --test --test-name-pattern="A3" testes/a-recebimento.test.js`

**Situação.** A arrumação e os casos de falha estão testados. A **leitura real pelo Claude ainda não foi
exercitada** neste ambiente (não havia chave); o código segue a documentação oficial do SDK.

## A4 — Conferência

**O que faz.** Olha os dados lidos e levanta **avisos**. Não bloqueia nada: quem decide é a dona.
Como não há extrato bancário, esta é a única checagem automática antes da decisão.

**Arquivo.** `a4-conferencia.js`.

| Aviso | Nível | Quando aparece |
|---|---|---|
| `agendado` | grave | O comprovante é de agendamento, não de pagamento |
| `favorecido_diferente` | grave | O documento de quem recebeu não bate com nenhuma conta dos Ajustes |
| `sem_valor` | grave | Não foi possível ler o valor |
| `sem_data` | atenção | Não foi possível ler a data |
| `data_futura` | atenção | A data do pagamento está no futuro |
| `codigo_pix_formato` | atenção | O código Pix não tem o formato “E + 31 caracteres” |
| `codigo_pix_horario` | atenção | O horário embutido no código Pix difere mais de 15 min do horário do comprovante |
| `leitura_incerta` | atenção | O leitor informou confiança baixa |
| `possivel_duplicado` | atenção | Já existe lançamento com mesmo valor, data e pagador (criado na etapa A6) |
| `favorecido_sem_conferir`, `sem_contas` | informação | Não deu para conferir o favorecido |

Aviso **grave** aparece em vermelho no cartão e a tela pede uma segunda confirmação antes de aceitar.

**Códigos de erro.** Nenhum — esta etapa só produz avisos.

**Para mudar.** Texto de um aviso: `TEXTOS`. Checagem nova: um bloco em `conferir()` e um item em `TEXTOS`.
Tolerância de horário do Pix: o número `15` (minutos) em `conferir()`. Lista de bancos pelo código: `BANCOS_POR_ISPB`
(é só informativa; banco desconhecido não gera aviso).

**Teste.** `node --test --test-name-pattern="A4" testes/a-recebimento.test.js`

## A5 — Vínculo

**O que faz.** Sugere de qual cliente é o pagamento, nesta ordem: documento do pagador → nome do
pagador → nome do cliente escrito na legenda ou na descrição. Quem paga nem sempre é o cliente: cada
ficha guarda os **pagadores conhecidos**, e a ferramenta aprende um novo sempre que a dona confirma um
pagamento escolhendo o cliente. Com mais de um candidato, **não escolhe nenhum**.

**Arquivo.** `a5-vinculo.js`. **Códigos de erro.** Nenhum.

**Para mudar.** Ordem ou critério das tentativas: `sugerirCliente`. O que é lembrado: `acrescentarPagador`.

**Teste.** `node --test --test-name-pattern="A5" testes/a-recebimento.test.js`

## A6 — Hipótese

**O que faz.** Cria o lançamento em **amarelo** (“a confirmar”). Amarelo não entra no balanço, não abate
saldo e não mexe no contador. Também barra a repetição: o mesmo código de transação nunca vira dois
lançamentos — o segundo comprovante é anexado ao primeiro.

**Arquivo.** `a6-hipotese.js`. **Código.** A6-01 (lançamento não encontrado).

**Para mudar.** Campos guardados em cada lançamento: objeto `lancamento` em `criarHipotese`.
Critério do aviso “possível duplicado”: o trecho marcado com `2)` na mesma função.

**Teste.** `node --test --test-name-pattern="A6" testes/a-recebimento.test.js`

## A7 — Decisão

**O que faz.** É a decisão da dona, exatamente como combinado:

| Ação | De | Para | Efeito |
|---|---|---|---|
| Confirmar pagamento | amarelo | **verde** | Entra no balanço, abate o saldo, zera o contador |
| Negar | amarelo | **vermelho** | Não conta em nada; **continua visível** na lista |
| Abrir e fechar sem escolher | amarelo | amarelo | Nada muda |
| Reabrir | verde ou vermelho | amarelo | Desfaz a decisão; se havia recibo emitido, ele é **anulado** (a tela avisa antes) |
| Corrigir dados | amarelo | amarelo | Ajusta valor, data, forma ou cliente; fica no histórico |

Tudo fica no **histórico** do lançamento: quem, o quê e quando.

**Arquivos.** `a7-decisao.js` e a janela do lançamento em `public/js/tela-lancamentos.js` (`ctx.abrirLancamento`).

**Códigos.** A7-02 (confirmar sem cliente) · A7-03 (sem valor) · A7-04 (sem data) · A7-05 (já decidido; reabra antes) · A7-06 (nada a reabrir) · A7-07 (correção com valor ou data inválidos).

**Para mudar.** O que é exigido para confirmar: início de `confirmar()`. Cores e rótulos dos estados:
`public/estilo.css` (bloco “Estados”) e `ESTADOS` em `public/js/ui.js`.

**Teste.** `node --test --test-name-pattern="caminho completo" testes/a-recebimento.test.js`

## A8 — Recibo

**O que faz.** Emite o recibo de um pagamento **confirmado (verde)**, para entregar ao cliente.

- O recibo ganha um **número** na primeira vez que é pedido (`0001/2026`, recomeça a cada ano) e esse
  número não muda mais: pedir de novo é a segunda via do mesmo recibo.
- Traz quem recebeu (dos Ajustes), o cliente, o valor em números e **por extenso**, o “referente a”,
  data, hora e forma do pagamento, o código da transação, quem pagou (quando não foi o próprio cliente)
  e, se ligado nos Ajustes, quanto já foi pago e quanto falta.
- O “referente a” padrão é: texto dos Ajustes + (assunto do cliente) + observação do pagamento.
  Dá para trocar em cada recibo, sem mudar o número.
- **Reabrir** o pagamento anula o recibo. Confirmando de novo, ele pode ser emitido outra vez com o mesmo número.
- Na tela: copiar o texto, copiar a imagem (para colar no WhatsApp), baixar em PDF ou em imagem, imprimir.

**Arquivos.** `a8-recibo.js` (regras, número e texto), `src/base/extenso.js` (valor por extenso),
`public/js/tela-recibo.js` (o papel na tela, a imagem e o PDF). O contador de números fica na gaveta
`ajustes`, registro `recibos`.

**Códigos.** A8-01 (o pagamento não está verde) · A8-02 (o pagamento não tem cliente).

**Para mudar.** Texto do recibo (o que é copiado): `textoDoRecibo`. Formato do número: `proximoNumero`.
“Referente a” padrão: `referentePadrao` e o campo nos **Ajustes**. Como a forma de pagamento é escrita: `FORMAS`.
Aparência do papel: `papel()` (tela e impressão) e `desenhar()` (imagem e PDF) em `tela-recibo.js`, e o
bloco “Recibo” de `public/estilo.css`. Quem assina, registro, CPF/CNPJ e cidade: tela **Ajustes**, bloco “Recibo”.

**Teste.** `node --test --test-name-pattern="A8" testes/recibo-e-contador.test.js` · valor por extenso: `--test-name-pattern="extenso"`

---

# Processo B — Clientes

## B1 — Ficha do cliente

**O que faz.** Cadastro: nome, valor combinado, parcela e dia de vencimento (opcionais), prazo de alerta
próprio (opcional), CPF/CNPJ, telefone, assunto, observação e pagadores conhecidos. Arquivar tira o
cliente das listas sem apagar os pagamentos.

**Arquivos.** `b1-ficha.js` e `public/js/tela-clientes.js`.

**Códigos.** B1-01 (sem nome) · B1-02 (não encontrado) · B1-03 (nome repetido entre clientes ativos) · B1-04 (campo numérico inválido).

**Para mudar.** Campo novo na ficha: `aplicarCampos` (servidor) e `formulario` (tela).
Ordem da lista de clientes: `listarClientes`.

**Teste.** `node --test --test-name-pattern="B1" testes/b-c-d.test.js`

## B2 — Saldo

**O que faz.** Pago = soma dos lançamentos **verdes**. A confirmar = soma dos **amarelos** (não abate).
Em aberto = combinado − pago. É recalculado a partir dos lançamentos toda vez que um deles muda
(confirmar, negar, reabrir, corrigir). Guarda também quando foi a última confirmação
(`ultima_confirmacao_em`, de onde o cronômetro parte) e a data do pagamento mais recente
(`ultimo_pagamento_em`, que vale para o vencimento). As duas são usadas pela etapa B3.

**Arquivo.** `b2-saldo.js`. **Códigos de erro.** Nenhum.

**Para mudar.** A conta está em `recalcularSaldo` e `saldoDe`.

**Teste.** `node --test --test-name-pattern="B2" testes/b-c-d.test.js`

## B3 — Contador e alerta

**O que faz.** O cronômetro mostra há quanto tempo foi a última **confirmação** de pagamento do cliente
(ou o cadastro, se nunca pagou). Regras:

- **Zera no clique em “Confirmar”** (decisão do contratante em 31/12/2026). A data que está no
  comprovante não entra nessa conta: um Pix feito ontem e confirmado agora deixa o cronômetro em zero.
- Pagamento lançado à mão já confirmado também zera, na hora do lançamento.
- Negar ou reabrir o que foi confirmado por último volta a conta para a confirmação anterior;
  confirmar de novo zera outra vez.
- Na tela, o cronômetro anda sozinho, segundo a segundo (`há 1 dia e 00:56:12`), e a ficha diz
  quando foi a confirmação.

O **alerta** acende quando o cronômetro passa do prazo (o da ficha, ou o geral dos Ajustes — padrão
30 dias) e ainda há saldo em aberto. O **vencimento** é outra conta e olha a **data do pagamento**: se
a ficha tem dia de vencimento, no próprio dia aparece “vence hoje”; a partir do dia seguinte sem
pagamento, “vencimento atrasado há N dias” (pagamento com data até 10 dias antes vale para aquele
vencimento). A ficha mostra também o próximo vencimento.

**Arquivos.** `b3-contador.js` (as contas) · `b2-saldo.js` (guarda `ultima_confirmacao_em` e
`ultimo_pagamento_em`) · `public/js/ui.js` (`tempoDesde`, `cronometro` e o relógio de um segundo) ·
`public/js/tela-clientes.js` (onde aparece). **Códigos de erro.** Nenhum.

**Para mudar.** Regra do alerta, do atraso e de onde o cronômetro parte: `situacaoDoCliente`
(para voltar a contar da data do pagamento, troque `ultima_confirmacao_em` por `ultimo_pagamento_em`).
Dias de antecipação: `ANTECIPACAO_DIAS`. Prazo geral: tela **Ajustes**. Formato do texto do cronômetro: `tempoDesde`.

**Teste.** `node --test --test-name-pattern="B3" testes/b-c-d.test.js testes/recibo-e-contador.test.js`

---

# Processo C — Caixa

## C1 — Saídas

**O que faz.** Despesas lançadas à mão (não há extrato bancário): descrição, categoria, valor e data.
Alterar e apagar ficam no histórico com o valor anterior.

**Arquivos.** `c1-saidas.js` e `public/js/tela-saidas.js`.

**Códigos.** C1-01 (falta descrição, valor ou data) · C1-02 (saída não encontrada).

**Para mudar.** Lista de categorias: `CATEGORIAS`.

**Teste.** `node --test --test-name-pattern="C1" testes/b-c-d.test.js`

## C2 — Balanço do mês e painel

**O que faz.** Entradas = lançamentos **verdes** com data de pagamento no mês. Saídas = despesas do mês.
Balanço = entradas − saídas. O que está amarelo aparece separado e não entra na conta. Também monta a
tela inicial: fila “a confirmar”, números do mês e clientes há mais tempo sem pagar.

**Arquivos.** `c2-balanco.js` e `public/js/tela-painel.js`.

**Código.** C2-01 (mês inválido).

**Importante.** Sem extrato bancário, o balanço mostra **o que foi lançado e confirmado aqui** — não é
uma conferência com o banco.

**Teste.** `node --test --test-name-pattern="C1 e C2" testes/b-c-d.test.js`

---

# Processo D — Acesso

## D1 — Senha, sessão e bloqueio de aparelhos

**O que faz.** Nesta primeira versão, uma pessoa só usa a ferramenta.
- **Primeiro acesso**: cria a senha. Exige a `CHAVE_INSTALACAO`, definida na hospedagem, para que ninguém consiga criar a senha de uma ferramenta recém-publicada.
- **Entrar**: a senha abre uma sessão de 30 dias naquele aparelho.
- **Cinco senhas erradas** seguidas travam a entrada por 15 minutos.
- **Aparelho perdido**: entrar por outro aparelho e usar **Ajustes → Bloquear os outros aparelhos**.
- A senha nunca é guardada; guarda-se o resultado de uma conta sem volta (PBKDF2). O mesmo vale para a sessão.

**Arquivos.** `d1-acesso.js`, `public/js/app.js` (telas de entrar e instalar), `public/js/tela-ajustes.js` (segurança).

**Códigos.** D1-01 (sem `CHAVE_INSTALACAO`) · D1-02 (chave errada) · D1-03 (senha curta) · D1-04 (já instalada) · D1-05 (senha incorreta) · D1-06 (travado por tentativas) · D1-07 (sessão terminou) · D1-08 (pedido sem o cabeçalho do painel) · D1-09 (ainda não instalada).

**Para mudar.** Duração da sessão: `VALIDADE_DIAS`. Tentativas e tempo de trava: `MAX_FALHAS`, `TRAVA_MINUTOS`.
**Quando entrarem mais pessoas** (secretária, advogadas): o histórico já grava “quem”; falta criar a lista de usuários nesta etapa.

**Esqueci a senha.** Não há recuperação por e-mail. Quem administra a hospedagem apaga o registro
`acesso` da tabela `ajustes` no banco D1 e a ferramenta volta ao “primeiro acesso” (os dados continuam).
O comando está em [PUBLICACAO.md](PUBLICACAO.md).

**Teste.** `node --test --test-name-pattern="D1" testes/b-c-d.test.js`

## D2 — Ajustes

**O que faz.** Guarda tudo o que muda de um escritório para outro: nome, **contas que recebem os
pagamentos**, prazo do alerta, números do WhatsApp e os dados do **recibo** (quem assina, registro
profissional, CPF/CNPJ, cidade, texto padrão do “referente a”, mostrar ou não o saldo). **Adaptar a
ferramenta para outro escritório é preencher esta tela** — nada disso está escrito no código.

**Não existe botão “Salvar”.** Cada campo é gravado sozinho assim que muda (ao sair do campo ou logo
depois de parar de digitar) e mostra ao lado “Salvando…” e “Salvo”. As contas favorecidas são gravadas
juntas, quando todas as linhas preenchidas têm CPF ou CNPJ. Antes de desenhar qualquer tela, o painel
espera as gravações pendentes (`ajustesGravados`), para nunca mostrar um valor antigo.

**Arquivos.** `d2-ajustes.js` (aceita cada campo sozinho) e `public/js/tela-ajustes.js` (`campoQueSalva`).
**Código.** D2-01 (campo inválido).

**Teste.** `node --test --test-name-pattern="D2" testes/b-c-d.test.js testes/recibo-e-contador.test.js`

---

# Base (Z)

## Z0 — Roteador

**O que faz.** Recebe cada pedido da tela e entrega à etapa certa. A tabela `ROTAS` em `src/roteador.js`
é o índice da ferramenta: cada linha diz qual endereço chama qual etapa. Todo erro sai no mesmo formato
(`{ erro: { codigo, etapa, mensagem } }`). Erros inesperados e falhas internas vão para **Ajustes → Ocorrências**.

**Códigos.** Z0-01 (erro não previsto — veja o detalhe em Ocorrências) · Z0-02 (pedido incompleto) · Z0-03 (endereço inexistente).

**Teste.** `node --test --test-name-pattern="Z0" testes/b-c-d.test.js`

## Z1 — Banco de dados

**O que faz.** Guarda tudo em “gavetas” (coleções): lançamentos, clientes, saídas, arquivos, histórico,
ocorrências, sessões, ajustes e entradas do WhatsApp. Há duas gavetas com comportamento idêntico:
`gaveta-memoria.js` (testes) e `gaveta-d1.js` (Cloudflare D1). As tabelas são criadas sozinhas na
primeira vez que a ferramenta roda. A lista de coleções está em `src/base/colecoes.js`.

**Códigos.** Z1-01 (o banco não respondeu ou não está ligado) · Z1-02 (registro repetido).

**Para mudar.** Filtro novo numa coleção: acrescente em `COLECOES` e suba `VERSAO_ESQUEMA`.
Trocar de banco: escreva outra gaveta com as mesmas oito funções e passe o teste das gavetas.

**Teste.** `node --test --test-name-pattern="gaveta" testes/base.test.js`

---

# Versão de teste (abre direto no Claude)

É a mesma ferramenta, com quatro peças trocadas. Se o erro apareceu **na versão de teste**, olhe primeiro aqui:

| Assunto | Arquivo |
|---|---|
| A página não abre, ou a faixa amarela do topo avisa um problema | `versao-de-teste/iniciar.js` |
| Dados que não ficam guardados; erro Z1-01 | `versao-de-teste/gaveta-espelhada.js` |
| Leitura do comprovante; erros A3-01, A3-02, A3-03, A3-05, A3-06 | `versao-de-teste/leitor-pagina.js` |
| PDF que não vira imagem | `versao-de-teste/pdf-para-imagem.js` |
| Botões de baixar o recibo que não aparecem ou não baixam | `versao-de-teste/iniciar.js` (`usarSalvar`) — dentro do Claude o download passa pelo recurso `downloads` do artefato, e não há impressão |
| Comprovante mandado na conversa com o Claude que não apareceu, ou apareceu errado, no painel | `ferramentas/entrada-pela-conversa.js` |

Todo o resto (conferência, vínculo, cores, saldo, contador, balanço) é o código das etapas acima, sem diferença.
Como montar e conferir: `versao-de-teste/LEIA-ME.md`.

---

# Telas (o que vale para todas)

| Assunto | Onde |
|---|---|
| **Janelas** (as que sobem por cima da tela): abrir, fechar, pilha de janelas | `abrirFolha` em `public/js/ui.js` |
| **Dado sempre atual:** depois de qualquer alteração, a tela de fundo e **todas** as janelas abertas marcadas como `viva` (ficha do cliente, lançamento) são remontadas | `ctx.atualizar` em `public/js/app.js` + `remontarFolhas` em `ui.js` |
| Abrir de novo o que já está aberto não empilha outra janela igual (`chave`) | `abrirFolha` em `ui.js` |
| Números que mudam “andando” (ladrilhos de dinheiro) | `valorAnimado` em `ui.js` |
| Ladrilhos do painel que levam para a lista (Entradas → Lançamentos confirmados; Saídas → Saídas) | `public/js/tela-painel.js` e `ctx.filtrarLancamentos` em `tela-lancamentos.js` |
| Cores, cantos arredondados, sombras, animações, tema claro e escuro | `public/estilo.css` (as animações ficam no fim; quem pede menos movimento no aparelho não vê nenhuma) |
| Entregar um arquivo gerado na tela (recibo) | `salvarArquivo` / `usarSalvar` em `public/js/api.js` |
| **Instalar no celular:** o bloco com o botão e o passo a passo (aparece na tela de entrada e nos Ajustes) | `public/js/instalar.js` |
| Nome, cores e ícones que o celular usa ao instalar | `public/manifest.webmanifest` e as linhas `<meta>`/`<link>` de `public/index.html` |
| Ícones do aplicativo (gerados do desenho `public/icone.svg`) | `node ferramentas/gerar-icones.js` |
| Aviso “Sem internet” e o que o navegador exige para oferecer “Instalar” | `public/sw.js` (não guarda telas nem dados no aparelho) |

**Regra para tela nova:** depois de gravar qualquer coisa, chame `await ctx.atualizar()` — nunca
redesenhe só a janela em que a pessoa está.

**Instalar no celular** só existe na versão hospedada (endereço próprio, com https). No Android o
Chrome oferece “Instalar” e a tela mostra o botão “Instalar agora”; no iPhone não há botão: é pelo
Safari, em Compartilhar → “Adicionar à Tela de Início” (a tela mostra o passo a passo). Instalar não
copia dados para o aparelho: o aplicativo é a mesma página, aberta em tela cheia, e precisa de internet.

---

# Testes

| Comando | O que confere |
|---|---|
| `npm run testar` | Todos os testes automáticos (etapas, gavetas, WhatsApp simulado e documentação) |
| `npm run testar:navegador` | O caminho inteiro num navegador de verdade, em tamanho de celular e de computador, contra o `npm run rodar`; refaz as fotos de `docs/telas/` |
| `npm run docs:erros` | Regera a tabela de códigos depois de mexer em `src/erros.js` |
| `npm run teste:conferir` | Monta a versão de teste e confere num navegador, com um substituto do Claude (inclui recibo, cronômetro, ajustes que se gravam sozinhos e a ficha que se atualiza por baixo) |

Os comprovantes de `testes/amostras/` são **fictícios** e trazem a faixa “amostra de teste — sem valor”.
