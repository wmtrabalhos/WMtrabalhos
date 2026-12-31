# Códigos de erro

> Arquivo gerado por `npm run docs:erros` a partir de `src/erros.js`. Não edite à mão.

Todo erro que a ferramenta mostra traz um código, por exemplo **A3-02**.

- A **letra** é o processo: **A** recebimento, **B** clientes, **C** caixa, **D** acesso, **Z** base.
- A letra com o **primeiro número** é a etapa (A3 = leitura do comprovante).
- O número depois do traço é o problema específico dentro da etapa.

Onde o código aparece: no aviso vermelho da tela (“… · código A3-02”) e, para falhas internas,
na lista **Ajustes → Ocorrências**, junto com o arquivo da etapa.

Como usar: ache o código abaixo, abra o arquivo indicado e leia o cabeçalho dele — cada arquivo
de etapa começa explicando o que entra, o que sai e o que mudar. O passo a passo completo de cada
etapa está em [MAPA-DAS-ETAPAS.md](MAPA-DAS-ETAPAS.md).

## Processo A — Recebimento

### A1 — Entrada (painel e WhatsApp)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A1-01** | Nenhum arquivo foi enviado. | O pedido chegou sem o campo "arquivo". | `src/processos/a-recebimento/a1-entrada-painel.js` |
| **A1-02** | Informe o valor e a data do pagamento. | Lançamento manual sem valor ou sem data. | `src/processos/a-recebimento/a1-entrada-painel.js` |
| **A1-10** | Verificação do WhatsApp recusada. | O token de verificação enviado pela Meta não é igual ao WHATSAPP_TOKEN_VERIFICACAO. | `src/processos/a-recebimento/a1-entrada-whatsapp.js` |
| **A1-11** | Assinatura do WhatsApp inválida. | O cabeçalho X-Hub-Signature-256 não confere com o WHATSAPP_SEGREDO_APP. | `src/processos/a-recebimento/a1-entrada-whatsapp.js` |
| **A1-12** | O WhatsApp ainda não foi configurado. | Faltam as variáveis WHATSAPP_* na hospedagem. | `src/processos/a-recebimento/a1-entrada-whatsapp.js` |
| **A1-13** | Não foi possível baixar o arquivo do WhatsApp. | Token de acesso vencido, mídia com mais de 7 dias ou falha da Meta. | `src/processos/a-recebimento/a1-entrada-whatsapp.js` |
| **A1-14** | Aviso do WhatsApp em formato inesperado. | O corpo recebido não é o JSON descrito na documentação da Meta. | `src/processos/a-recebimento/a1-entrada-whatsapp.js` |

### A2 — Arquivo (guarda do comprovante)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A2-01** | O arquivo é grande demais (limite de 8 MB). | Foto ou PDF acima do limite. | `src/processos/a-recebimento/a2-arquivo.js` |
| **A2-02** | Tipo de arquivo não aceito. Envie foto (JPG, PNG, WebP) ou PDF. | O conteúdo do arquivo não é imagem nem PDF. | `src/processos/a-recebimento/a2-arquivo.js` |
| **A2-03** | Comprovante não encontrado. | O arquivo pedido não existe no banco. | `src/processos/a-recebimento/a2-arquivo.js` |
| **A2-04** | O arquivo chegou vazio. | Envio interrompido ou arquivo com 0 bytes. | `src/processos/a-recebimento/a2-arquivo.js` |

### A3 — Leitura (dados do comprovante)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A3-01** | A leitura automática não está configurada. Preencha os dados à mão. | Falta a chave ANTHROPIC_API_KEY na hospedagem. | `src/processos/a-recebimento/a3-leitor-claude.js` |
| **A3-02** | A leitura automática não respondeu. Tente ler de novo ou preencha à mão. | Falha de rede ou do serviço de leitura. | `src/processos/a-recebimento/a3-leitor-claude.js` |
| **A3-03** | A leitura voltou em formato inesperado. Tente ler de novo ou preencha à mão. | A resposta do leitor não seguiu o formato pedido. | `src/processos/a-recebimento/a3-leitura.js` |
| **A3-05** | A chave da leitura automática foi recusada. | ANTHROPIC_API_KEY inválida, revogada ou sem crédito. | `src/processos/a-recebimento/a3-leitor-claude.js` |
| **A3-06** | Muitas leituras ao mesmo tempo. Aguarde um minuto e tente de novo. | Limite de uso do serviço de leitura. | `src/processos/a-recebimento/a3-leitor-claude.js` |

### A4 — Conferência (favorecido, código Pix, agendamento)

Esta etapa não gera erros: quando algo não bate, ela produz um aviso no lançamento ou simplesmente não sugere nada.

### A5 — Vínculo (de qual cliente é)

Esta etapa não gera erros: quando algo não bate, ela produz um aviso no lançamento ou simplesmente não sugere nada.

### A6 — Hipótese (entra em amarelo)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A6-01** | Lançamento não encontrado. | O id pedido não existe. | `src/processos/a-recebimento/a6-hipotese.js` |

### A7 — Decisão (confirmar, negar, reabrir, corrigir)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A7-02** | Escolha o cliente antes de confirmar. | Confirmação sem cliente vinculado. | `src/processos/a-recebimento/a7-decisao.js` |
| **A7-03** | Informe o valor antes de confirmar. | Valor vazio ou zero. | `src/processos/a-recebimento/a7-decisao.js` |
| **A7-04** | Informe a data do pagamento antes de confirmar. | Data vazia ou inválida. | `src/processos/a-recebimento/a7-decisao.js` |
| **A7-05** | Este lançamento já foi decidido. Reabra antes de mudar. | Tentativa de confirmar, negar ou corrigir algo que não está mais em amarelo. | `src/processos/a-recebimento/a7-decisao.js` |
| **A7-06** | Este lançamento ainda está a confirmar; não há o que reabrir. | Reabertura de algo que já está em amarelo. | `src/processos/a-recebimento/a7-decisao.js` |
| **A7-07** | Valor ou data em formato inválido. | Correção com valor que não é dinheiro ou data que não existe. | `src/processos/a-recebimento/a7-decisao.js` |

### A8 — Recibo (emitir para o cliente)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **A8-01** | Só dá para emitir recibo de pagamento confirmado (verde). | Pedido de recibo de um lançamento amarelo ou vermelho. | `src/processos/a-recebimento/a8-recibo.js` |
| **A8-02** | Este pagamento não tem cliente. Escolha o cliente antes de emitir o recibo. | Lançamento confirmado cujo cliente foi apagado ou nunca foi escolhido. | `src/processos/a-recebimento/a8-recibo.js` |

## Processo B — Clientes

### B1 — Ficha do cliente

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **B1-01** | Informe o nome do cliente. | Nome vazio. | `src/processos/b-clientes/b1-ficha.js` |
| **B1-02** | Cliente não encontrado. | O id pedido não existe. | `src/processos/b-clientes/b1-ficha.js` |
| **B1-03** | Já existe um cliente com esse nome. Diferencie o nome (ex.: acrescente o assunto). | Dois clientes ativos com o mesmo nome confundem o vínculo automático. | `src/processos/b-clientes/b1-ficha.js` |
| **B1-04** | Confira os campos: valor combinado, parcela, dia de vencimento (1 a 31) e dias de alerta. | Algum campo numérico da ficha está fora do formato. | `src/processos/b-clientes/b1-ficha.js` |

### B2 — Saldo

Esta etapa não gera erros: quando algo não bate, ela produz um aviso no lançamento ou simplesmente não sugere nada.

### B3 — Contador e alerta

Esta etapa não gera erros: quando algo não bate, ela produz um aviso no lançamento ou simplesmente não sugere nada.

## Processo C — Caixa

### C1 — Saídas

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **C1-01** | Informe descrição, valor e data da saída. | Campo obrigatório vazio ou inválido. | `src/processos/c-caixa/c1-saidas.js` |
| **C1-02** | Saída não encontrada. | O id pedido não existe. | `src/processos/c-caixa/c1-saidas.js` |

### C2 — Balanço do mês e painel

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **C2-01** | Mês inválido. | O mês deve vir como AAAA-MM. | `src/processos/c-caixa/c2-balanco.js` |

## Processo D — Acesso

### D1 — Senha, sessão e bloqueio de aparelhos

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **D1-01** | A instalação não foi liberada. | Falta a variável CHAVE_INSTALACAO na hospedagem. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-02** | Chave de instalação incorreta. | A chave digitada não é igual à CHAVE_INSTALACAO. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-03** | A senha precisa ter pelo menos 10 caracteres. | Senha curta. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-04** | A ferramenta já foi instalada. | Já existe uma senha cadastrada. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-05** | Senha incorreta. | Senha digitada não confere. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-06** | Muitas tentativas. Aguarde 15 minutos. | Cinco senhas erradas seguidas. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-07** | Entre de novo com a sua senha. | Sessão inexistente, vencida ou bloqueada. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-08** | Pedido recusado por segurança. | Faltou o cabeçalho X-GFKN que o painel envia em toda alteração. | `src/processos/d-acesso/d1-acesso.js` |
| **D1-09** | A ferramenta ainda não foi instalada. | Tentativa de entrar antes de criar a senha. | `src/processos/d-acesso/d1-acesso.js` |

### D2 — Ajustes

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **D2-01** | Confira os ajustes: os documentos devem ser CPF ou CNPJ, e o alerta deve ser de 1 dia ou mais. | Campo dos ajustes fora do formato. | `src/processos/d-acesso/d2-ajustes.js` |

## Processo Z — Base

### Z0 — Roteador (pedidos do painel)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **Z0-01** | Algo deu errado do nosso lado. O erro foi registrado nas Ocorrências. | Erro não previsto no código. | `src/roteador.js` |
| **Z0-02** | O pedido chegou incompleto. | Corpo do pedido não é JSON válido. | `src/roteador.js` |
| **Z0-03** | Endereço não encontrado. | Rota inexistente. | `src/roteador.js` |

### Z1 — Banco de dados (gaveta)

| Código | O que a pessoa vê | O que costuma causar | Onde mexer |
|---|---|---|---|
| **Z1-01** | O banco de dados não respondeu. | Falha no D1 ou banco não vinculado (binding DB). | `src/base/gaveta-d1.js` |
| **Z1-02** | Este registro já existe. | Tentativa de criar duas vezes o mesmo id ou o mesmo código de transação. | `src/base/colecoes.js` |

## Erro de rede

O aviso “Sem conexão com a ferramenta” (código **REDE**) não vem do servidor: o aparelho não conseguiu falar com a ferramenta.
Confira a internet. Se persistir com internet funcionando, a hospedagem está fora do ar.
