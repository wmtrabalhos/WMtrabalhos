# Gestão Financeira KN

Painel para um escritório de advocacia acompanhar **quem pagou, quanto e quando**.

Cada comprovante que chega entra como **hipótese, em amarelo**. A dona do escritório abre o item e escolhe:

| Ela faz | O item fica | Efeito |
|---|---|---|
| **Confirmar pagamento** | 🟢 verde | Entra no balanço, abate o saldo do cliente, zera o contador |
| **Negar** | 🔴 vermelho | Não conta em nada e continua visível na lista |
| Fecha sem escolher | 🟡 amarelo | Nada muda |

Não há leitura de extrato bancário: a confirmação é sempre dela.

Além disso: ficha de cada cliente com valor combinado, pago e em aberto; cronômetro ao vivo que zera a
cada pagamento confirmado, com alerta; **recibo numerado** de cada pagamento confirmado (texto, PDF ou imagem);
saídas lançadas à mão; balanço do mês. No celular, a ferramenta pode ser **instalada na tela inicial** e abre como aplicativo.

![Painel](docs/telas/09-painel.png)

## Situação (30/12/2026)

- **Pronto e testado no computador:** todas as etapas e o painel — 43 testes automáticos e um teste de ponta a ponta no navegador (23 verificações, celular e computador).
- **Versão de teste:** a mesma ferramenta montada para abrir como página privada no Claude, sem hospedagem — ver [versao-de-teste/LEIA-ME.md](versao-de-teste/LEIA-ME.md).
- **Ainda não feito:** publicação na internet (depende de conta de hospedagem), leitura real dos comprovantes pelo Claude (depende de chave de API) e entrada pelo WhatsApp com a Meta de verdade.

Os detalhes do que foi e do que não foi verificado estão no [registro de desenvolvimento](docs/REGISTRO-DE-DESENVOLVIMENTO.md).

## Como o projeto é organizado

O código é separado por **processo** e **etapa**, e cada etapa tem os seus **códigos de erro**.
Quando aparecer um erro como `A3-02`, a letra e o primeiro número (`A3`) dizem a etapa e o arquivo.

| Documento | Para quê |
|---|---|
| [docs/MAPA-DAS-ETAPAS.md](docs/MAPA-DAS-ETAPAS.md) | **Comece por aqui para mexer em algo**: o que cada etapa faz, em que arquivo está, como mudar e como testar |
| [docs/CODIGOS-DE-ERRO.md](docs/CODIGOS-DE-ERRO.md) | Todos os códigos de erro, o que causa cada um e onde mexer |
| [docs/REGISTRO-DE-DESENVOLVIMENTO.md](docs/REGISTRO-DE-DESENVOLVIMENTO.md) | O que foi decidido, construído e testado em cada etapa; onde anotar as próximas mudanças |
| [docs/PUBLICACAO.md](docs/PUBLICACAO.md) | Como colocar no ar, ligar a leitura automática e o WhatsApp, e adaptar para o escritório |
| [docs/telas/](docs/telas/) | Fotos das telas, feitas pelo teste de navegador |

```
src/
  erros.js                  catálogo de códigos de erro (uma faixa por etapa)
  roteador.js               liga cada pedido da tela à etapa certa
  worker.js                 entrada na hospedagem (Cloudflare)
  base/                     dinheiro, datas, valor por extenso, texto, banco de dados
  processos/
    a-recebimento/          A1 entrada · A2 arquivo · A3 leitura · A4 conferência · A5 vínculo · A6 hipótese · A7 decisão · A8 recibo
    b-clientes/             B1 ficha · B2 saldo · B3 cronômetro e alerta
    c-caixa/                C1 saídas · C2 balanço e painel
    d-acesso/               D1 senha e sessão · D2 ajustes
public/                     as telas (painel, lançamentos, clientes, saídas, ajustes, recibo)
testes/                     testes automáticos por etapa + comprovantes fictícios
versao-de-teste/            as peças próprias da versão que abre direto no Claude
ferramentas/                gerador da tabela de erros, das amostras, testes de navegador e montagem da versão de teste
docs/                       os documentos acima
```

## Rodar no computador

Precisa de Node.js 22 ou mais novo.

```bash
npm install
printf 'LEITOR=simulado\nCHAVE_INSTALACAO=chave-de-teste-local\n' > .dev.vars
npm run rodar        # abre em http://localhost:8787
```

No primeiro acesso, a chave de instalação é `chave-de-teste-local`. Com `LEITOR=simulado` a ferramenta
não lê de verdade: use os comprovantes fictícios de `testes/amostras/`.

```bash
npm run testar       # todos os testes automáticos
```

## Cuidados

- Os comprovantes de `testes/amostras/` são fictícios. **Não coloque comprovantes reais nem dados de clientes neste repositório.**
- Chaves e senhas nunca ficam no código: vão para a hospedagem como segredos (ver [PUBLICACAO.md](docs/PUBLICACAO.md)).
