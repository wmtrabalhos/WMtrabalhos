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
| 30/12/2026 | A ferramenta **emite recibo** do pagamento confirmado. | Pedido do contratante depois do primeiro teste. |
| 31/12/2026 | O cronômetro do cliente **zera no clique em “Confirmar”**. | Decisão do contratante. Substitui a escolha técnica de 30/12, que contava da data e hora do pagamento (ver B3). |
| 30/12/2026 | Na tela de Ajustes nada depende de botão “Salvar”: cada campo se grava sozinho. | Escolha técnica, a partir de uma falha vista no teste. |
| 30/12/2026 | Depois de qualquer alteração, a tela e **todas** as janelas abertas são atualizadas. | Escolha técnica, a partir de uma falha vista no teste. |

## Situação geral em 30/12/2026

| Parte | Situação |
|---|---|
| Etapas A2 a A8, B, C, D e base | Construídas e testadas (43 testes automáticos) |
| Painel (telas) | Construído e testado de ponta a ponta num navegador, em tamanho de celular e de computador (23 verificações) |
| Instalação no celular | Construída e testada no navegador de teste (manifesto, ícones, serviço de página). **Ainda não instalada num celular de verdade** |
| Recibo (A8) | Construído e testado: número, texto, PDF e imagem. **O texto do recibo ainda não foi revisto pela dona do escritório** |
| Banco de dados no Cloudflare (D1) | Testado no computador com o `wrangler dev` (mesmo motor); **não publicado** |
| Leitura real pelo Claude (A3) | **Não exercitada**: não havia chave de API neste ambiente |
| Entrada pelo WhatsApp (A1) | Testada com avisos simulados; **nunca recebeu um aviso real da Meta** |
| Publicação na internet | **Pendente** — depende de conta de hospedagem |
| Versão de teste que abre direto no Claude | Página privada na conta do contratante, **em uso por ele** desde 30/12/2026 (o primeiro teste dele gerou os ajustes registrados abaixo); conferida aqui com um substituto do Claude (11 verificações) |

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

**30/12/2026 — hora no lançamento à mão (ajuste depois do teste do contratante)**
- Motivo: um pagamento lançado à mão “hoje” entrava sem horário e o cronômetro do cliente mostrava 8 horas logo depois do lançamento (ver B3).
- O que mudou: a janela “Lançar à mão” ganhou o campo **Hora**, já preenchido com a hora de agora. Mudando a data para outro dia, a hora é apagada (pode ser digitada). A observação do lançamento passa a aparecer no recibo.
- Arquivos: `public/js/tela-lancamentos.js` (`ctx.lancarAMao`), `public/js/ui.js` (`horaLocal`). O servidor já aceitava a hora.
- Teste: `testes/recibo-e-contador.test.js` (“pagamento só com data…”) e `npm run teste:conferir`.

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

**30/12/2026 — negar por dentro da ficha do cliente não atualizava a ficha (falha vista no teste do contratante)**
- Motivo: ele abriu um pagamento a partir da ficha do cliente, reabriu e negou. No banco o saldo ficou certo, mas a ficha, que estava por baixo, continuou mostrando o valor como pago e o cartão verde. Só a janela de cima e a tela de fundo eram redesenhadas.
- O que mudou: toda decisão (confirmar, negar, reabrir, corrigir) agora atualiza a tela de fundo e **todas** as janelas abertas (ver “Telas”). Reabrir um pagamento que tem recibo avisa antes e anula o recibo.
- Arquivos: `public/js/tela-lancamentos.js` (`refazer`), `public/js/ui.js`, `public/js/app.js`, `src/processos/a-recebimento/a7-decisao.js` (`reabrir`).
- Teste: `npm run teste:conferir` (“negar o pagamento por dentro da ficha…”) e `npm run testar:navegador`.

## A8 — Recibo

**30/12/2026 — construção (pedido do contratante: “ele não emite o recibo”)**
- Motivo: no teste, ele procurou onde gerar um recibo para o cliente e não havia.
- O que foi feito: etapa nova. Recibo só de pagamento **verde** e com cliente. Número `0001/AAAA` dado na primeira emissão e fixo dali em diante (pedir de novo é segunda via). Valor por extenso. “Referente a” = texto padrão dos Ajustes + assunto do cliente + observação do pagamento, com troca por recibo. Mostra o saldo do contrato (pode desligar nos Ajustes). Reabrir o pagamento anula o recibo; confirmando de novo, o mesmo número volta a valer.
- Na tela: botão “Emitir recibo” na janela do pagamento confirmado; papel sempre branco; copiar texto, copiar imagem, baixar PDF, baixar imagem, imprimir. O PDF é montado na própria página, sem biblioteca.
- Privacidade: o CPF do cliente e o de quem assina saem só em parte, como no resto da ferramenta; CNPJ sai inteiro.
- Arquivos: `src/processos/a-recebimento/a8-recibo.js`, `src/base/extenso.js`, `src/erros.js` (A8-01, A8-02), `src/roteador.js` (rota), `src/processos/d-acesso/d2-ajustes.js` (dados de quem assina), `public/js/tela-recibo.js`, `public/js/api.js` (`salvarArquivo`), `public/estilo.css` (bloco “Recibo”).
- Testes: `testes/recibo-e-contador.test.js` (extenso; número, segunda via, anulação, numeração por ano, quem pagou, saldo). No navegador: papel na tela, texto copiado, PDF e imagem entregues (`npm run teste:conferir`) e download de verdade do PDF (`npm run testar:navegador`).
- **A confirmar com a dona:** o texto do recibo (é um modelo simples de recibo de honorários), se o saldo deve aparecer, e se o CPF de quem assina deve sair inteiro. **Não verificado:** a impressão (não foi impressa nenhuma folha).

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

**30/12/2026 — ajuste.** O saldo passou a guardar se o último pagamento confirmado tinha horário (`ultimo_pagamento_so_data`), para o cronômetro (B3). A conta do saldo não mudou. Arquivo: `b2-saldo.js`. Teste: `testes/recibo-e-contador.test.js`.

**31/12/2026 — data da última confirmação.** O saldo passou a guardar `ultima_confirmacao_em` (o último clique em “Confirmar” entre os pagamentos verdes), de onde o cronômetro parte (B3). O campo `ultimo_pagamento_so_data`, de ontem, deixou de existir. Fichas gravadas antes desta mudança são recalculadas sozinhas na primeira leitura (`fichaEmDia`). A conta do saldo não mudou. Arquivos: `b2-saldo.js`, `b1-ficha.js`. Teste: `testes/recibo-e-contador.test.js` (“ficha gravada antes desta regra…”).

## B3 — Contador e alerta

**30/12/2026 — construção.**
- Contador em dias, horas e minutos desde o último pagamento **confirmado** (ou desde o cadastro, se nunca pagou); zera a cada pagamento confirmado.
- Alerta quando passa do prazo e ainda há saldo. Prazo geral nos Ajustes (padrão **30 dias** — *valor inicial escolhido por mim, a confirmar*), com prazo próprio por cliente.
- Vencimento opcional: “em atraso” quando o vencimento passou sem pagamento; pagamento até 10 dias antes vale para aquele vencimento. *(Regra simples escolhida para a primeira versão; não controla parcela por parcela.)*

**Testes:** contador minuto a minuto, alerta aos 30 dias, prazo próprio, quitação, atraso por vencimento, pagamento adiantado.

**Pendente:** confirmar com a dona o prazo padrão do alerta e se ela quer controle parcela por parcela.

**30/12/2026 — cronômetro (falhas vistas no teste do contratante: “o cronômetro não está funcionando direito”)**
- O que ele viu: (1) um pagamento lançado à mão “agora” apareceu com mais de 8 horas; (2) um Pix do dia anterior, confirmado na hora, apareceu com “1 d 0 h 56 min” — ele esperava começar do zero; (3) cliente cadastrado no dia do vencimento apareceu como “vencimento atrasado há 0 d”; (4) o número só mudava a cada 30 segundos, parecendo parado.
- Causas: (1) pagamento sem horário era contado a partir do meio-dia; (2) a conta parte da hora do pagamento, não do clique — a tela não dizia isso; (3) o dia do vencimento já contava como atraso; (4) relógio lento.
- O que mudou: pagamento sem horário conta em dias inteiros (“hoje”, “há 1 dia”) e o lançamento à mão passou a ter hora (A1). A ficha diz de onde a conta parte (“Pago em 29/12 às 19:29. O cronômetro conta desde a hora do pagamento, e não do clique em confirmar”). No dia do vencimento aparece “vence hoje”; atraso só do dia seguinte em diante. O cronômetro anda segundo a segundo, com dias e horas:minutos:segundos, e a ficha tem uma barra até o prazo do aviso e o próximo vencimento.
- **Decisão que ficou comigo e precisa de confirmação:** manter a conta a partir da hora do pagamento. Para o escritório, “há quanto tempo o cliente não paga” é o tempo desde o pagamento. Se a dona preferir contar do clique, a troca é em um ponto (ver MAPA, B3, “Para mudar”).
- Arquivos: `src/processos/b-clientes/b3-contador.js`, `b2-saldo.js`, `src/base/datas.js` (`proximoVencimento`), `public/js/ui.js` (`tempoDesde`, `cronometro`), `public/js/tela-clientes.js`.
- Testes: `testes/recibo-e-contador.test.js` (com e sem hora; “vence hoje”; próximo vencimento) e `testes/b-c-d.test.js` (ajustado para pagamento com hora). No navegador: o texto do cronômetro muda sozinho em 1,3 s.

**31/12/2026 — o cronômetro zera no clique em “Confirmar” (decisão do contratante)**
- Motivo: perguntei ontem de onde a conta devia partir; a resposta dele, por escrito: “o cronômetro tem que zerar no clique em confirmar”.
- O que mudou: a conta parte do momento da confirmação (`decisao.em` do pagamento verde confirmado por último), e não mais da data do comprovante. Com isso a regra de “pagamento sem horário conta em dias inteiros”, de ontem, deixou de existir: toda confirmação tem hora. Negar ou reabrir a última confirmação volta para a anterior; confirmar de novo zera outra vez. A ficha passou a dizer “Confirmado em … O cronômetro zera a cada clique em ‘Confirmar pagamento’”.
- O que **não** mudou: o vencimento continua olhando a data do pagamento (um pagamento feito no dia 5 e confirmado no dia 8 vale para o vencimento do dia 5). O alerta de “dias sem pagar” segue o cronômetro, ou seja, agora conta da confirmação.
- Consequência a saber: se a dona demorar a confirmar, o tempo “sem pagar” fica menor do que o tempo real desde o pagamento.
- Arquivos: `src/processos/b-clientes/b3-contador.js`, `b2-saldo.js`, `b1-ficha.js`, `public/js/ui.js`, `public/js/tela-clientes.js`, `public/estilo.css`.
- Testes: `testes/recibo-e-contador.test.js` (“o cronômetro zera no clique em Confirmar…”: Pix da véspera confirmado depois, segundo pagamento, negar, reconfirmar, ficha antiga) e `testes/b-c-d.test.js`. No navegador: comprovante de dias antes, confirmado na hora, mostra `há 00:00:0x` (`npm run teste:conferir`).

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

**30/12/2026 — painel mais interativo (pedido do contratante).** Os ladrilhos “Entradas confirmadas” e “Saídas” viraram botões que levam à lista de onde o número vem; os valores mudam “andando” quando o número muda. Arquivos: `public/js/tela-painel.js`, `tela-lancamentos.js` (`ctx.filtrarLancamentos`), `ui.js` (`valorAnimado`). Conferido no navegador (o ladrilho de entradas abre a lista só com os verdes).

---

# Processo D — Acesso

## D1 — Senha, sessão e bloqueio de aparelhos

**30/12/2026 — construção.** Primeiro acesso protegido por chave de instalação; senha de 10 caracteres ou mais; sessão de 30 dias por aparelho; trava de 15 minutos depois de cinco erros; “bloquear os outros aparelhos”; troca de senha desconecta os demais aparelhos.

**Testes:** instalação com chave errada, senha curta, dupla instalação, sessão de outro aparelho bloqueada, trava por tentativas, sessão vencida, troca de senha; no navegador, sair e entrar.

**Pendente:** não há recuperação de senha pela tela (há um comando para quem administra a hospedagem); acesso de mais pessoas não existe ainda.

## D2 — Ajustes

**30/12/2026 — construção.** Nome do escritório, contas favorecidas, prazo do alerta, números do WhatsApp. A tela também mostra as **Ocorrências** (erros internos com código, etapa e arquivo) e o significado de cada etapa.

**Testes:** gravação, CPF da conta mascarado, campos inválidos.

**30/12/2026 — o prazo do aviso “voltava para 30” (falha vista no teste do contratante)**
- Motivo: ele digitou 3 dias e, ao sair e voltar para a aba, estava 30. O histórico do teste mostra que só o botão “Salvar WhatsApp” foi clicado: o campo do prazo ficava em outro bloco, com outro botão “Salvar”, e o valor digitado nunca chegou a ser enviado.
- O que mudou: a tela não tem mais botão “Salvar”. Cada campo é gravado sozinho ao mudar e mostra “Salvando…” e “Salvo”. O servidor aceita cada campo isolado. Antes de desenhar qualquer tela, o painel espera as gravações pendentes.
- Também entrou nesta tela o bloco **Recibo** (quem assina, registro, CPF/CNPJ, cidade, texto do “referente a”, mostrar saldo) — ver A8.
- Arquivos: `public/js/tela-ajustes.js` (`campoQueSalva`, `ajustesGravados`), `src/processos/d-acesso/d2-ajustes.js`, `public/js/app.js`.
- Testes: `testes/recibo-e-contador.test.js` (“cada campo dos ajustes é gravado sozinho…”); no navegador, digitar o prazo, trocar de aba na mesma hora e voltar (`npm run teste:conferir` e `npm run testar:navegador`).
- **Observação:** o valor que ele digitou no teste (3 dias) não foi gravado por mim no banco dele; ele digita de novo.

---

# Base (Z)

## Z0 — Roteador / Z1 — Banco de dados

**30/12/2026 — construção.** Um roteador único liga cada endereço à etapa; erros sempre no formato `{ erro: { codigo, etapa, mensagem } }`. Duas gavetas com o mesmo comportamento (memória e D1); tabelas criadas sozinhas.

**30/12/2026 — correção durante os testes.** Dois registros criados no mesmo milésimo de segundo podiam aparecer fora de ordem no histórico. O identificador passou a carregar um número de ordem.

**Testes:** o mesmo roteiro roda nas duas gavetas; a de D1 também foi exercitada pelo teste de navegador contra o `wrangler dev`.

**30/12/2026 — rota do recibo.** `POST /api/lancamentos/:id/recibo` (etapa A8). O contador de números de recibo fica na gaveta `ajustes`, registro `recibos`; nenhuma tabela nova.

---

# Telas (o que vale para todas)

**30/12/2026 — janelas sempre atuais (falha vista no teste do contratante; ver A7)**
- O que mudou: as janelas abertas ficam numa pilha. Depois de qualquer alteração, `ctx.atualizar()` redesenha a tela de fundo e remonta todas as janelas “vivas” (ficha do cliente, lançamento), mantendo a rolagem e o que estava aberto. Pedir uma janela que já está aberta volta para ela em vez de empilhar outra igual. Duas remontagens da mesma janela nunca correm ao mesmo tempo (isso duplicava os botões durante o desenvolvimento e foi pego pelo teste de navegador).
- Arquivos: `public/js/ui.js` (`abrirFolha`, `remontarFolhas`, `fecharFolhas`), `public/js/app.js` (`ctx.atualizar`).

**30/12/2026 — visual mais fluido e menos quadrado (pedido do contratante)**
- O que mudou: cantos mais redondos e botões em formato de pílula; janelas que sobem de baixo no celular e flutuam no meio da tela no computador, com entrada e saída animadas e fundo desfocado; cartões e linhas que levantam ao passar o mouse e afundam ao toque; cores de estado que mudam com transição; barras de progresso animadas; avisos que deslizam; telas que entram suavemente ao trocar de aba; navegação de baixo com marcador; tecla Esc fecha a janela; cartão de pagamento lançado à mão não diz mais “Pagador não identificado”.
- Tema claro e escuro seguem o aparelho e também o que a página pedir; quem pede “menos movimento” no aparelho não vê animação.
- Arquivo: `public/estilo.css` (reescrito, com um índice de “onde mexer” no topo) e pequenos ajustes nas telas.
- Conferido: fotos de celular e de computador olhadas uma vez (painel, ficha, recibo, ajustes); as fotos de `docs/telas/` foram refeitas. **“Fluido” é impressão de quem usa: precisa do olho do contratante.**

**31/12/2026 — instalar na tela inicial do celular (pedido do contratante)**
- Motivo: ele pediu um formato de teste para baixar e usar no celular.
- O que foi feito: a versão hospedada passou a ser instalável. Manifesto completo (nome curto “Financeiro KN”, tela cheia, retrato), ícones em PNG (192, 512, recortável para Android e 180 para iPhone), serviço de página mínimo (`public/sw.js`: não guarda telas nem dados; mostra “Sem internet” quando não há conexão) e o bloco **Instalar no celular** na tela de entrada e nos Ajustes — botão “Instalar agora” onde o navegador oferece (Android) e passo a passo onde não oferece (iPhone).
- Na versão de teste dentro do Claude não há instalação (o bloco não aparece).
- Arquivos: `public/js/instalar.js`, `public/manifest.webmanifest`, `public/sw.js`, `public/index.html`, `public/icone-*.png`, `ferramentas/gerar-icones.js`, `public/js/app.js`, `public/js/tela-ajustes.js`, `public/js/api.js` (`consegue('instalar')`), `versao-de-teste/iniciar.js`.
- Teste: `npm run testar:navegador` — o navegador lê o manifesto sem erros e não vê impedimento para instalar; os ícones têm o tamanho declarado; o serviço de página fica ativo; sem internet aparece o aviso e, com a volta da conexão, a ferramenta reabre. `npm run teste:conferir` confere que o bloco não aparece dentro do Claude.
- **Não verificado:** a instalação num celular de verdade (Android e iPhone) — o navegador de teste não instala aplicativos.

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

**30/12/2026 — recibo e ajustes do primeiro teste na versão de teste**
- O que mudou: a página passou a pedir o recurso de **downloads** do artefato para entregar o recibo em PDF ou imagem (dentro do Claude, uma página não pode iniciar download comum nem imprimir; por isso lá não há botão “Imprimir”). Sem o recurso, os botões de baixar não aparecem e ficam “Copiar texto” e “Copiar imagem”.
- Arquivos: `versao-de-teste/iniciar.js` (`usarSalvar`), `ferramentas/teste-da-versao-de-teste.js` (substituto do recurso de downloads e 5 verificações novas).
- Teste: `npm run teste:conferir` — 11 verificações.
- **Não verificado:** o download de verdade dentro do Claude (o pedido de confirmação que o Claude mostra) e a cópia da imagem para a área de transferência dentro do Claude.

---

# Pendências que dependem de decisão

1. **Hospedagem:** confirmar Cloudflare (ou outra) e de quem será a conta.
2. **Leitura:** criar a chave da Anthropic e escolher o modelo (custo × qualidade × retenção de dados).
3. **WhatsApp:** escolher o caminho (número dedicado ou coexistência) e fazer os testes reais.
4. **Regras a confirmar com a dona:** prazo padrão do alerta (30 dias), se o lançamento à mão deve entrar já confirmado, se ela recebe nas duas contas (a do escritório e a pessoal) como rotina.
5. **Recibo:** a dona precisa rever o texto, preencher quem assina (nome, OAB, CPF/CNPJ, cidade) e dizer se o saldo do contrato deve aparecer.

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
