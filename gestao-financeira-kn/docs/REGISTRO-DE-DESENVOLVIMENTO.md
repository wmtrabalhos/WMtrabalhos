# Registro de desenvolvimento

O registro é organizado **por processo e por etapa**, na mesma divisão do código e dos códigos de erro.
Para cada etapa: o que foi decidido, o que foi construído, como foi testado e o que ficou pendente.
Toda mudança futura deve ser anotada na seção da etapa correspondente (modelo no fim deste arquivo).

- Onde fica cada etapa e como mexer: [MAPA-DAS-ETAPAS.md](MAPA-DAS-ETAPAS.md)
- Todos os códigos de erro: [CODIGOS-DE-ERRO.md](CODIGOS-DE-ERRO.md)
- Como publicar: [PUBLICACAO.md](PUBLICACAO.md)

## Decisões gerais (valem para todas as etapas)

| Data | Decisão | Origem |
|---|---|---|
| 30/12/2026 | O nome da ferramenta é **Gestão Financeira KN**. | Definido pelo contratante. |
| 30/12/2026 | **Sem extrato bancário.** Não há importação nem conciliação; quem confirma cada pagamento é a dona do escritório. | Definido pelo contratante. |
| 30/12/2026 | Formato de **painel (dashboard)**. Cada comprovante entra como hipótese em **amarelo**; ao clicar, ela escolhe **confirmar** (fica **verde**) ou **negar** (fica **vermelho** e continua visível); se sair sem escolher, continua amarelo. | Definido pelo contratante. |
| 30/12/2026 | Na primeira versão, **uma pessoa só** usa a ferramenta. | Definido pelo contratante. |
| 30/12/2026 | Primeiro uma versão **de teste**, feita exatamente como a definitiva; depois é só adaptar para o escritório. | Definido pelo contratante. |
| 30/12/2026 | O desenvolvimento é registrado **por processo e etapa**, para que um erro ou um pedido de mudança leve direto ao lugar certo. | Definido pelo contratante. |
| 30/12/2026 | Grupo de WhatsApp não serve como entrada (a API oficial não entrega mensagens de grupos comuns). | Pesquisa na documentação oficial da Meta — relatório em `reports/`. |
| 30/12/2026 | Código separado em 4 processos (A recebimento, B clientes, C caixa, D acesso) + base, com um arquivo e uma faixa de códigos de erro por etapa. | Escolha técnica. |
| 30/12/2026 | Dinheiro guardado em centavos inteiros; datas no horário de Brasília; CPF completo nunca é guardado (só os seis dígitos do meio). | Escolha técnica. |
| 30/12/2026 | Tudo que muda de um escritório para outro fica na tela de **Ajustes**, não no código. | Escolha técnica. |
| 30/12/2026 | Hospedagem preparada para **Cloudflare Workers + D1**. | Escolha técnica **ainda não confirmada pelo contratante** — depende da conta dele. |
| 30/12/2026 | Leitura dos comprovantes pelo **Claude (API da Anthropic)**, modelo padrão `claude-opus-5-6`, trocável por configuração. | Escolha técnica; **modelo e custo a confirmar** (ver PUBLICACAO.md). |

## Situação geral em 30/12/2026

| Parte | Situação |
|---|---|
| Etapas A2 a A7, B, C, D e base | Construídas e testadas (35 testes automáticos) |
| Painel (telas) | Construído e testado de ponta a ponta num navegador, em tamanho de celular e de computador (20 verificações) |
| Banco de dados no Cloudflare (D1) | Testado no computador com o `wrangler dev` (mesmo motor); **não publicado** |
| Leitura real pelo Claude (A3) | **Não exercitada**: não havia chave de API neste ambiente |
| Entrada pelo WhatsApp (A1) | Testada com avisos simulados; **nunca recebeu um aviso real da Meta** |
| Publicação na internet | **Pendente** — depende de conta de hospedagem |
| Versão de teste que abre direto no Claude | Montada e criada como página privada na conta do contratante; conferida aqui com um substituto do Claude (6 verificações); **ainda não usada no Claude de verdade** |

---

# Processo A — Recebimento

## A1 — Entrada (painel e WhatsApp)

**30/12/2026 — construção**
- Porta “Enviar comprovante” (foto ou PDF, vários de uma vez) e porta “Lançar à mão” (dinheiro ou sem comprovante).
- Lançamento à mão pode entrar já confirmado, porque é a própria dona que digita. *(Escolha de desenho; fácil de desligar em `entradaManual`.)*
- Entrada pelo WhatsApp: verificação inicial da Meta, conferência da assinatura de cada aviso, download da mídia, proteção contra aviso repetido e botão “Tentar de novo” para mídia que falhou.
- **Decisão de privacidade:** só é lido o que foi encaminhado de propósito (remetentes autorizados → número da ferramenta, ou aplicativo do escritório → número da dona). Documentos que clientes mandam ao escritório não são lidos.
- No celular, fotos acima de 1,5 MB são reduzidas antes do envio.

**Testes:** envio pelo painel (navegador); 8 testes do WhatsApp com avisos simulados (verificação, assinatura, filtros, repetição, coexistência, nota de texto, mídia que some, endereço fora da Meta).

**Pendente:** teste com a Meta de verdade; confirmar a versão da API (`v23.0` é palpite configurável); escolher caminho A ou B.

## A2 — Arquivo

**30/12/2026 — construção**
- Aceita JPG, PNG, WebP e PDF, até 8 MB; tipo conferido pelo conteúdo, não pelo nome.
- Mesmo arquivo enviado duas vezes é guardado uma vez.
- Arquivos guardados no próprio banco (D1), em pedaços de 900 KB. *(Simples e sem serviço extra; se o volume crescer muito, trocar por armazenamento de arquivos — a mudança fica só nas funções `gravarBlob`/`lerBlob` da gaveta.)*

**Testes:** tipos, arquivo vazio, arquivo que não é imagem; arquivo de 2 MB ida e volta nas duas gavetas.

## A3 — Leitura

**30/12/2026 — construção**
- Instruções e formato de resposta em `a3-leitura.js`; chamada ao Claude em `a3-leitor-claude.js` pelo SDK oficial, com saída em formato fixo.
- Nunca transcreve agência, conta ou chave Pix; o conteúdo do comprovante é tratado como material a ler, nunca como instrução.
- Falha de leitura não perde o comprovante: ele entra em amarelo com o código do erro e pode ser preenchido à mão ou lido de novo.
- Leitor simulado para testes.

**Verificação anterior à construção:** dois comprovantes reais (um PDF de Pix e uma foto de comprovante) foram lidos à mão nesta mesma sessão para definir os campos; nenhum dado deles foi copiado para o repositório.

**Testes:** arrumação da resposta; resposta fora do formato; leitor fora do ar; sem leitor; “ler de novo”.

**Pendente:** exercitar a leitura real com chave de API; medir custo e qualidade por modelo; decidir o modelo.

## A4 — Conferência

**30/12/2026 — construção**
- Avisos: agendamento, favorecido fora das contas cadastradas, sem valor, sem data, data futura, código Pix fora do formato, horário do código Pix diferente do comprovante, leitura incerta.
- A conferência do código Pix usa a estrutura pública do identificador (E + banco de origem + data e hora + sequência).
- Como não há extrato, estes avisos são a única checagem automática. **Limite conhecido:** nenhum deles prova que o dinheiro entrou; um comprovante adulterado com dados coerentes passa. Quem garante é a conferência da dona.

**Testes:** um caso para cada aviso; comprovante correto sem avisos; conta pessoal com CPF mascarado reconhecida.

**Pendente:** a lista de bancos pelo código (`BANCOS_POR_ISPB`) é só informativa e veio em parte de memória — conferir antes de confiar no nome do banco exibido.

## A5 — Vínculo

**30/12/2026 — construção**
- Sugere o cliente por documento do pagador, nome do pagador ou nome do cliente na legenda.
- Guarda “quem costuma pagar” por cliente e aprende a cada confirmação.
- Com dois candidatos, não sugere nenhum.

**Testes:** pagador desconhecido, pagador aprendido, legenda, pagador ligado a dois clientes.

## A6 — Hipótese

**30/12/2026 — construção**
- Todo comprovante entra em amarelo; amarelo não conta em nada.
- Mesmo código de transação nunca vira dois lançamentos (inclusive se dois avisos chegarem ao mesmo tempo — o banco barra o segundo).
- Sem código de transação: mesmo valor, data e pagador gera o aviso “possível duplicado”.

**Testes:** mesmo arquivo duas vezes; outra foto do mesmo pagamento; depósitos parecidos sem código.

## A7 — Decisão

**30/12/2026 — construção**
- Confirmar (verde), negar (vermelho, continua visível), reabrir (volta a amarelo), corrigir dados (só em amarelo).
- Para confirmar é preciso cliente, valor e data.
- Aviso grave pede uma segunda confirmação na tela.
- Histórico de quem fez o quê em cada lançamento.

**30/12/2026 — ajuste depois do teste no navegador**
- Os botões “Confirmar pagamento” e “Negar” ficavam no fim de uma janela longa no celular. Passaram para um rodapé fixo da janela, sempre visíveis.
- Os avisos de erro ficavam escondidos atrás da janela aberta. Agora aparecem por cima dela.

**Testes:** caminho completo (amarelo → verde → reabrir → vermelho), tentativa de decidir duas vezes, confirmação sem cliente; no navegador, as três cores e o “fechar sem escolher”.

---

# Processo B — Clientes

## B1 — Ficha do cliente

**30/12/2026 — construção.** Cadastro com valor combinado, parcela, vencimento e prazo de alerta opcionais; nome não pode repetir entre clientes ativos (confundiria o vínculo); arquivar em vez de apagar.

**Testes:** campos obrigatórios, nome repetido, campo inválido, arquivar e reativar.

**30/12/2026 — correção depois do teste no navegador**
- Motivo: a ficha do cliente mostrava o texto “null” no topo quando não havia alerta nem atraso.
- O que mudou: as telas passaram a usar o ajudante `juntar()` (em `public/js/ui.js`), que ignora valores vazios.
- Arquivos: `public/js/ui.js` e todas as telas em `public/js/`.
- Teste: o teste de navegador agora reprova qualquer tela que mostre “null”, “undefined” ou “NaN”.

## B2 — Saldo

**30/12/2026 — construção.** Pago = verdes; a confirmar = amarelos (não abate); em aberto = combinado − pago. Recalculado a partir dos lançamentos a cada mudança.

**Testes:** saldo depois de confirmar, negar, reabrir e quitar.

## B3 — Contador e alerta

**30/12/2026 — construção.**
- Contador em dias, horas e minutos desde o último pagamento **confirmado** (ou desde o cadastro, se nunca pagou); zera a cada pagamento confirmado.
- Alerta quando passa do prazo e ainda há saldo. Prazo geral nos Ajustes (padrão **30 dias** — *valor inicial escolhido por mim, a confirmar*), com prazo próprio por cliente.
- Vencimento opcional: “em atraso” quando o vencimento passou sem pagamento; pagamento até 10 dias antes vale para aquele vencimento. *(Regra simples escolhida para a primeira versão; não controla parcela por parcela.)*

**Testes:** contador minuto a minuto, alerta aos 30 dias, prazo próprio, quitação, atraso por vencimento, pagamento adiantado.

**Pendente:** confirmar com a dona o prazo padrão do alerta e se ela quer controle parcela por parcela.

---

# Processo C — Caixa

## C1 — Saídas

**30/12/2026 — construção.** Despesas lançadas à mão, com categoria; alteração e exclusão ficam no histórico com o valor anterior.

**Testes:** criar, alterar, apagar, campos obrigatórios, histórico.

## C2 — Balanço do mês e painel

**30/12/2026 — construção.** Entradas confirmadas − saídas, por mês; “a confirmar” mostrado à parte; tela inicial com a fila amarela primeiro, depois os números do mês e os clientes há mais tempo sem pagar.

**30/12/2026 — ajuste depois do teste no navegador.** Na lista de lançamentos, o filtro “Todos” escondia um amarelo cuja data caía em outro mês. Agora o que está amarelo aparece sempre, de qualquer mês.

**Testes:** balanço de dois meses, amarelo e vermelho fora da conta; no navegador, R$ 2.250,00 de entradas − R$ 700,00 de saídas = R$ 1.550,00.

**Limite conhecido:** sem extrato, o balanço é o que foi lançado e confirmado na ferramenta, não o saldo do banco.

---

# Processo D — Acesso

## D1 — Senha, sessão e bloqueio de aparelhos

**30/12/2026 — construção.** Primeiro acesso protegido por chave de instalação; senha de 10 caracteres ou mais; sessão de 30 dias por aparelho; trava de 15 minutos depois de cinco erros; “bloquear os outros aparelhos”; troca de senha desconecta os demais aparelhos.

**Testes:** instalação com chave errada, senha curta, dupla instalação, sessão de outro aparelho bloqueada, trava por tentativas, sessão vencida, troca de senha; no navegador, sair e entrar.

**Pendente:** não há recuperação de senha pela tela (há um comando para quem administra a hospedagem); acesso de mais pessoas não existe ainda.

## D2 — Ajustes

**30/12/2026 — construção.** Nome do escritório, contas favorecidas, prazo do alerta, números do WhatsApp. A tela também mostra as **Ocorrências** (erros internos com código, etapa e arquivo) e o significado de cada etapa.

**Testes:** gravação, CPF da conta mascarado, campos inválidos.

---

# Base (Z)

## Z0 — Roteador / Z1 — Banco de dados

**30/12/2026 — construção.** Um roteador único liga cada endereço à etapa; erros sempre no formato `{ erro: { codigo, etapa, mensagem } }`. Duas gavetas com o mesmo comportamento (memória e D1); tabelas criadas sozinhas.

**30/12/2026 — correção durante os testes.** Dois registros criados no mesmo milésimo de segundo podiam aparecer fora de ordem no histórico. O identificador passou a carregar um número de ordem.

**Testes:** o mesmo roteiro roda nas duas gavetas; a de D1 também foi exercitada pelo teste de navegador contra o `wrangler dev`.

---

# Versão de teste (abre direto no Claude)

**30/12/2026 — construção**
- Motivo: o contratante quer testar a ferramenta antes de adaptá-la ao escritório, e a publicação na internet depende de uma conta de hospedagem ainda não definida.
- O que foi feito: a mesma ferramenta (mesmas etapas e telas) montada para abrir como página privada no Claude. O “servidor” roda dentro da página, os dados ficam no próprio artefato e a etapa A3 (leitura) é feita pelo Claude da conta de quem usa. PDF é convertido em imagem antes de entrar. Não há senha nem WhatsApp.
- Arquivos: `versao-de-teste/` (`iniciar.js`, `gaveta-espelhada.js`, `leitor-pagina.js`, `pdf-para-imagem.js`, `index.html`), `ferramentas/montar-versao-de-teste.js`, `ferramentas/teste-da-versao-de-teste.js`. Nada em `src/` ou `public/` precisou mudar: os pontos de encaixe já existiam.
- Teste: `npm run teste:conferir` — 6 verificações com um substituto do Claude escrito a partir do contrato documentado.
- **Não verificado:** a página dentro do Claude de verdade (guarda real, autorização, qualidade da leitura de comprovantes reais, biblioteca de PDF). Detalhes em `versao-de-teste/LEIA-ME.md`.

---

**30/12/2026 — entrada pela conversa (etapa A1, só na versão de teste)**
- Motivo: o contratante é o usuário do teste, no papel da dona do escritório. Ele mandou um comprovante na conversa esperando vê-lo no painel dele, como acontecerá com o WhatsApp. Na primeira resposta o comprovante foi apenas lido e demonstrado com dados inventados; ele corrigiu: o teste é com ele.
- O que foi feito: nova origem de lançamento, `conversa` (“Enviado na conversa com o Claude”). O comprovante recebido na conversa é lido pelo Claude e passa pelas mesmas etapas (A2, A4, A5, A6) em `ferramentas/entrada-pela-conversa.js`, que devolve o que gravar no banco do artefato. A decisão continua sendo só da pessoa, no painel.
- Arquivos: `ferramentas/entrada-pela-conversa.js` (novo), `public/js/ui.js` (nome da origem), `src/processos/a-recebimento/a6-hipotese.js` (comentário), `versao-de-teste/iniciar.js` (frase da faixa do topo começa com maiúscula).
- Teste: `testes/entrada-pela-conversa.test.js` (2 testes, dados fictícios). Conferido também num navegador que a página abre com os dados gravados desse jeito, mostrando o lançamento em amarelo com a imagem.
- Feito na prática: o primeiro comprovante real do contratante foi lançado assim no artefato dele, com a conta dele cadastrada nos Ajustes como favorecida. **Ainda não confirmado por ele na página de verdade.**

**30/12/2026 — “Como chegou” passa a dizer WhatsApp (pedido do contratante)**
- Motivo: a conversa está simulando o WhatsApp, então a tela deve mostrar o que o escritório vai ver.
- O que foi feito: o lançamento que entra pela conversa aparece como “Recebido pelo WhatsApp”. O dado guardado continua `conversa`, para separar a simulação do WhatsApp de verdade quando ele for ligado.
- Arquivo: `public/js/ui.js` (`ORIGENS`). Para mudar esse texto de novo, é só ali.

---

# Pendências que dependem de decisão

1. **Hospedagem:** confirmar Cloudflare (ou outra) e de quem será a conta.
2. **Leitura:** criar a chave da Anthropic e escolher o modelo (custo × qualidade × retenção de dados).
3. **WhatsApp:** escolher o caminho (número dedicado ou coexistência) e fazer os testes reais.
4. **Regras a confirmar com a dona:** prazo padrão do alerta (30 dias), se o lançamento à mão deve entrar já confirmado, se ela recebe nas duas contas (a do escritório e a pessoal) como rotina.

---

# Modelo para registrar a próxima mudança

Copie para a seção da etapa em que a mudança aconteceu:

```
**DD/MM/AAAA — título curto**
- Motivo: (o erro que apareceu, com o código, ou o pedido de quem usa)
- O que mudou: (em palavras simples)
- Arquivos: (os que foram alterados)
- Teste: (qual teste cobre; resultado de "npm run testar")
```

Se a mudança criar um código de erro novo: acrescente em `src/erros.js`, rode `npm run docs:erros`
e cite o código na etapa correspondente do MAPA-DAS-ETAPAS.md (um teste automático confere as duas coisas).
