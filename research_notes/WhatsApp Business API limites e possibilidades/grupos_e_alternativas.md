# WhatsApp Business Platform (Cloud API) e GRUPOS: o que a API oficial lê, o que não lê, e alternativas para o "grupo de lançamentos"

> **Data da pesquisa:** 30/12/2026. **Geografia:** Brasil.
> **Legenda:** [OFICIAL] = documentação da Meta (developers.facebook.com) · [PARCEIRO] = documentação de Solution Partner (360dialog, Infobip, Twilio etc.) · [TERCEIRO] = blog/guia de fornecedor não-parceiro citado só como apoio · [NÃO CONFIRMADO] = sem fonte confiável.
> **Limitação de método (importante):** nesta sessão o host `developers.facebook.com` está bloqueado pela política de rede (WebFetch e curl recusados), e o WebFetch também falhou para sites de parceiros. Por isso **nenhuma página foi aberta diretamente**: todos os trechos "entre aspas" abaixo são **extratos devolvidos pelo buscador (WebSearch) a partir das páginas indicadas**. Os trechos decisivos apareceram de forma idêntica em 2–3 buscas independentes, mas a redação exata deve ser conferida na página viva antes de ser citada em contrato/proposta. O buscador também avisou que algumas páginas foram indexadas há 184–548 dias.

---

## 0. Veredito do cenário: grupo criado no app (número do escritório + número pessoal do(a) titular) lido pela API — funciona?

### Takeaway
**Não funciona.** Um grupo criado à mão no WhatsApp/WhatsApp Business app não é lido, sincronizado nem "ecoado" para a API oficial; e a Groups API da Cloud API não está disponível para números que rodam no WhatsApp Business app (coexistência), exige Official Business Account e só trabalha com grupos criados pela própria API. O mesmo resultado se obtém, de forma suportada, com **mensagem 1:1** (do app do escritório para o número do(a) titular, capturada por `smb_message_echoes`) ou com mensagens enviadas **para** um número ligado à API (webhook `messages`).

### Cited Findings
- [OFICIAL] Tabela de funcionalidades da coexistência, linha "Group chats" (linha achatada pelo buscador; colunas = app / Cloud API): **"Group chats: No change. Not supported. Group chats will not be synchronized."** Ou seja: no app nada muda; na Cloud API grupos não são suportados e não são sincronizados. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL] A Groups API exclui expressamente números do app: **"Groups are not available for WhatsApp Business app phone numbers and phone numbers onboarded to Multi-solution Conversations"**. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] Pré-requisito do "Get started" da Groups API: **"Your business number is in use with Cloud API (not the WhatsApp Business app)."** — [Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)
- [OFICIAL] Elegibilidade atual: **"the Groups API is now open to all businesses with an Official Business Account (OBA)"** (página com data de atualização 16/06/2026 segundo o buscador). — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [PARCEIRO] 360dialog repete as duas coisas: na coexistência, os grupos continuam disponíveis no app, "but are not synchronized and are not supported through the WhatsApp API"; e a Groups API é "unavailable for Coexistence users". — [360dialog – Using WhatsApp App and Cloud API simultaneously](https://docs.360dialog.com/partner/waba-management/phone-number-and-hosting/using-whatsapp-app-and-cloud-api-simultaneously); [360dialog – Groups](https://docs.360dialog.com/docs/messaging/groups)
- [OFICIAL] A documentação da Groups API só descreve grupos que a empresa **cria pela API**; o número que cria o grupo é sempre incluído como criador e administrador, e os participantes só entram por link de convite enviado pela empresa. Não existe, nas páginas retornadas, endpoint para "entrar" ou "adotar" um grupo criado no app. — [Group management (reference)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/)
- [NÃO CONFIRMADO — relato de desenvolvedor no fórum da Meta, não é doc oficial] "A Groups API só funciona com grupos criados pela API; grupos existentes não podem ser adotados." — [Developer Community Forum – "Groups API caps at 8 participants…"](https://developers.facebook.com/community/threads/1084199161066371/)

### Inferences
- O cenário falha em **três camadas independentes**: (1) a coexistência não sincroniza nem ecoa conversas de grupo do app; (2) a Groups API não aceita número que está no WhatsApp Business app; (3) mesmo num número só-API, o grupo teria de ser criado pela API por uma conta OBA — e aí a recepcionista não conseguiria postar "pelo app do escritório", porque o número não estaria no app.
- Bibliotecas não oficiais (WhatsApp Web automatizado) conseguem ler grupos, mas estão fora das regras oficiais — o título do tópico do fórum da Meta citado acima menciona que "unofficial numbers get banned". Não é alternativa suportada.
- A intenção do grupo ("mandar a nota como se fosse para o(a) titular") é atendida **sem grupo**: a mesma nota enviada em conversa 1:1 do app do escritório para o número pessoal do(a) titular gera o webhook `smb_message_echoes` (ver seção 6, alternativa a).

### Gaps
- Não foi localizada, na doc oficial, uma frase literal do tipo "groups must be created via the API" ou "existing groups cannot be added". A conclusão vem (i) do silêncio da doc sobre grupos pré-existentes, (ii) do modelo "empresa cria → convida por link" e (iii) de relato no fórum da Meta e guias de terceiros. Conferir a [Groups API FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/) quando o host estiver liberado.

---

## 1. Groups API da Cloud API: lançamento, status em dez/2026 e elegibilidade

### Takeaway
A Groups API foi anunciada no changelog em **06/10/2025**; em **03/02/2026** foi aberta a todas as empresas com **Official Business Account (OBA)**. Não foi encontrado rótulo oficial "beta" nem "GA". Segue indisponível para números do WhatsApp Business app (coexistência) e para números em Multi-solution Conversations. Não foi encontrada restrição oficial por país (nem menção específica ao Brasil).

### Cited Findings
- [OFICIAL] 06/10/2025 — changelog: **"Introducing WhatsApp Groups API, which enables programmatic creation and management of groups on WhatsApp."** — [WhatsApp changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog)
- [OFICIAL] 03/02/2026 — changelog registra que os grupos da Cloud API passam a estar disponíveis para todas as empresas com Official Business Account (o buscador nota que a entrada é rotulada "Cloud API", não "Groups API"). — [WhatsApp changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog)
- [OFICIAL] 14/05/2026 — changelog: passa a ser possível marcar mensagens de grupo como lidas pelo mesmo endpoint de Messages. — [WhatsApp changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog); [Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/) (página datada de 04/11/2026 segundo o buscador)
- [OFICIAL] Estado atual (página atualizada em 16/06/2026): **"the Groups API is now open to all businesses with an Official Business Account (OBA)"**. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] Exclusões: **"Groups are not available for WhatsApp Business app phone numbers and phone numbers onboarded to Multi-solution Conversations"**; a Calling API não é suportada em grupos. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] Pré-requisitos do "Get started": número em uso na Cloud API (não no app); servidor de webhook; app inscrito nos campos `group_lifecycle_update`, `group_participants_update`, `group_settings_update`, `group_status_update`; app inscrito na conta (WABA); permissão `whatsapp_business_messaging`. — [Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)
- [PARCEIRO — possível desatualização] A doc da 360dialog ainda lista, além de OBA, limite de mensagens de **no mínimo 100.000 conversas iniciadas pela empresa em 24h móveis**. — [360dialog – Groups](https://docs.360dialog.com/docs/messaging/groups); **conflita** com a página oficial atual, que cita apenas OBA — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [PARCEIRO] Twilio registra que a Meta lançou a WhatsApp Groups API em outubro de 2025; a "group messaging" que a Twilio oferece via Conversations API é outro modelo (tudo passa por um remetente comercial, não é grupo nativo; a página do exemplo é antiga, ~4 anos). — [Twilio – WhatsApp best practices and FAQs](https://www.twilio.com/docs/whatsapp/best-practices-and-faqs); [Twilio Code Exchange – WhatsApp Group Messaging](https://www.twilio.com/code-exchange/whatsapp-group-messaging)
- [PARCEIRO/TERCEIRO] MSG91 lista os mesmos requisitos da Meta. — [MSG91 – WhatsApp Group eligibility](https://msg91.com/help/whatsapp/whatsapp-group-eligibility)
- [NÃO CONFIRMADO — relato de fórum] Há empresa que disse cumprir todos os pré-requisitos e ainda recebeu erro ao criar grupos. — [Meta Developer Community – WhatsApp Groups API](https://developers.facebook.com/community/threads/1778585529779143/)
- [OFICIAL — histórico] Antes da Cloud API: a FAQ antiga registra a descontinuação de grupos na API anterior em 2020 (a partir de 08/07/2020, números que ainda não estavam em grupo deixaram de poder criar/gerenciar grupos). — [Meta Developer FAQ](https://developers.facebook.com/support/faq/)

### Inferences
- Linha do tempo 2025–2026: sem grupos na Cloud API até out/2025 → Groups API (06/10/2025, acesso restrito) → aberta a todo OBA (03/02/2026) → marcar como lida (14/05/2026) → mudança de cobrança (01/10/2026, seção 3).
- O requisito de "100 mil" na 360dialog parece ser resquício do critério de lançamento; a fonte oficial mais recente fala só em OBA. Tratar "OBA" como o requisito vigente e o "100 mil" como a conferir com o parceiro.
- Para um escritório de advocacia pequeno, o gargalo é o **OBA** — e, de qualquer modo, o número teria de sair do WhatsApp Business app.
- Brasil: como não há restrição de país documentada para a Groups API e a Cloud API opera no Brasil, não há indício de bloqueio geográfico — mas isso é ausência de evidência, não confirmação.

### Gaps
- Rótulo formal beta/GA: não encontrado.
- Verificação de empresa (business verification) como requisito específico da Groups API: não apareceu nos extratos; não confirmado.
- Lista oficial de países da Groups API / menção ao Brasil: não encontrada. Um guia de terceiros (entre os resultados: Periskope / InstantReply / Conecxt — não foi possível identificar qual) afirma que o recurso existe "in all countries Cloud API is available in" — [NÃO CONFIRMADO].
- Critérios atuais para obter OBA e se o selo "Meta Verified" equivale a OBA para a Groups API: não pesquisado/confirmado.
- Suporte da Groups API nativa em Infobip, Gupshup, Sinch, Vonage e Wati: nada encontrado nas docs desses parceiros.

---

## 2. Como os grupos funcionam na Groups API (criação, limites, entrada de participantes, admin)

### Takeaway
O grupo nasce na API: o número comercial cria o grupo, vira criador/admin e convida pessoas **somente por link de convite**. Limites: **8 participantes por grupo**, **10.000 grupos por número**, **uma única empresa Cloud API por grupo**. Não há caminho documentado para a API entrar, ler ou gerenciar grupo criado no app.

### Cited Findings
- [OFICIAL] "Quick facts": **"max group participants: 8"** e **"max groups you can create: 10,000 per business number"**; apenas uma empresa Cloud API por grupo. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] O número comercial usado para criar o grupo é sempre adicionado como criador e administrador. — [Group management (reference)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/)
- [OFICIAL] Grupos são "invite-only": os participantes entram pelo link de convite que a empresa envia; o desenvolvedor não adiciona pessoas diretamente. — [Group management (reference)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/); [Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)
- [OFICIAL] FAQ: motivos para alguém não conseguir entrar pelo link — link apagado, participante removido anteriormente, grupo cheio. — [Groups API FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/)
- [OFICIAL] Remoção de participantes: endpoint aceita lista de até 8, identificados por telefone/WhatsApp ID ou por business-scoped user ID quando o telefone não está disponível. — [Group management (reference)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/)
- [OFICIAL] Existem páginas de referência separadas para gestão de grupos, consulta e pedidos de entrada (join requests). — [Groups Management API](https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-phone-number/groups-management-api); [Groups Join Requests API](https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/groups/groups-join-requests-api)
- [PARCEIRO] 360dialog repete: máx. 8 participantes, 10.000 grupos por número, uma empresa Cloud API por grupo. — [360dialog – Groups](https://docs.360dialog.com/docs/messaging/groups)
- [NÃO CONFIRMADO — fórum] A API só opera grupos criados por ela; não dá para "adotar" grupos/comunidades existentes. — [Developer Community Forum](https://developers.facebook.com/community/threads/1084199161066371/)
- [TERCEIRO — autoria não identificada com precisão] Guias de fornecedores retornados na busca resumem: a API "isn't a remote control for the groups already on your phone"; `GET /{phone_number_id}/groups` é paginado (até 1.024 por página). — entre os resultados: [Periskope – Groups API requirements, eligibility & limits](https://periskope.app/blog/whatsapp-groups-api-requirements-eligibility-limits); [InstantReply – WhatsApp Groups API guide](https://www.instantreply.co/blog/whatsapp-groups-api-guide); [Watask – Does WhatsApp Business API support groups?](https://www.watask.com/guides/does-whatsapp-business-api-support-groups)

### Inferences
- "Grupo criado à mão no app" e "grupo da Groups API" são mundos separados: o primeiro só existe no app; o segundo só existe para números só-API com OBA.
- Com teto de 8 participantes, a Groups API serve a grupos pequenos de atendimento/negociação, não a comunidades.

### Gaps
- Frase oficial literal sobre grupos pré-existentes não localizada (ver Gaps da seção 0).
- Não confirmado se a empresa pode sair do grupo ou transferir a administração.

---

## 3. Webhooks, tipos de mensagem e preço em grupos da API

### Takeaway
Em grupo **criado pela API**, as mensagens dos participantes chegam ao webhook `messages` com o campo **`group_id`** e o remetente em `from`. Suportados: texto, mídia e templates de texto/mídia. Cobrança por mensagem **por destinatário entregue**; desde **01/10/2026** houve mudança relevante (mensagens de serviço deixaram de ser ilimitadamente gratuitas).

### Cited Findings
- [OFICIAL] Mensagens recebidas em grupo trazem `group_id` no objeto da mensagem; `from` (e o objeto `contacts`) apontam para o participante que enviou. — [Group messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/group/); [Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/)
- [OFICIAL] Tipos suportados: texto, mídia, templates de texto e de mídia. Não suportados: chamadas, mensagens temporárias, visualização única, templates de autenticação, comércio, mensagens interativas, editar e apagar mensagens. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] Tipo não suportado enviado por participante chega como `type: "unsupported"` com erro 130501, **"Message type is not currently supported."** — [Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/)
- [OFICIAL] Status (sent/delivered/read) de mensagens de grupo podem vir agregados em um único webhook; usam o ID do grupo como destinatário. — [Webhooks for Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/webhooks/)
- [OFICIAL] Webhooks de gestão: `group_lifecycle_update`, `group_participants_update`, `group_settings_update`, `group_status_update`. — [Webhooks for Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/webhooks/)
- [OFICIAL] Preço: **"Groups API uses Cloud API's per-message pricing model to determine if a given message is billable. However, you are charged each time a billable message is delivered to someone in the group."** (template de marketing entregue a 5 pessoas = 5 mensagens cobradas). — [Groups API Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/pricing/)
- [OFICIAL] **"Messaging rates for Groups API are the same as per-messaging pricing rates for 1 to 1 messaging."** Mensagens de utilidade em grupo não entram em faixas de volume. — [Groups API Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/pricing/)
- [OFICIAL — mudança de 2026] **"As of October 1, 2026, utility messages sent within an open group customer service window are charged, and non-template messages are free only while the business phone number is within its free tier."** A franquia de 1.000 mensagens é compartilhada com as mensagens de serviço 1:1 do mesmo número; cada envio em grupo consome 1 unidade por destinatário entregue. — [Groups API Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/pricing/)
- [OFICIAL — mudança de 2026] Regra geral desde 01/10/2026: mensagens de **serviço** (não-template, dentro da janela de 24h) passam a ser cobradas por mensagem após a franquia de **1.000 mensagens de serviço por número por mês** (não acumulam); sem meio de pagamento cadastrado, a Meta entrega só dentro da franquia. Eram gratuitas desde 01/11/2024. — [Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [Upcoming pricing updates… service and utility messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages)
- [OFICIAL — conferir] O extrato cita, em exemplo para o Brasil, taxa de entrega de cerca de **0,68 centavo de dólar por mensagem** de serviço (tarifas de serviço iguais às de utilidade/autenticação por mercado). — [Upcoming pricing updates… service and utility messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages)
- [TERCEIRO — conflito; autoria não identificada com precisão] Um dos guias de terceiros retornados na busca (candidatos: fedrianto.com, InstantReply, Conecxt, GetGabs) diz que a API de grupos "does not send media", contrariando a página da Meta que lista mídia como suportada. — candidato mais provável: [fedrianto.com – Getting WhatsApp's Groups API Actually Working](https://fedrianto.com/getting-whatsapps-groups-api-actually-working/); contradito por [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)

### Inferences
- A cobrança incide sobre mensagens que **a empresa entrega**; receber mensagem (webhook de entrada) não é item tarifado nos trechos de preço encontrados. Para o caso do escritório, o custo relevante é só o de eventuais respostas automáticas ("lançamento registrado ✅"), que desde 01/10/2026 consomem a franquia de 1.000/mês do número.
- Texto, imagem e documento (PDF) são "mídia/texto" e, portanto, cobertos em grupo da API; mas isso só interessa a quem é elegível à Groups API.

### Gaps
- Tabela de tarifas vigente para o Brasil (valor exato em BRL/USD): não extraída; o valor de 0,68 ¢ veio de um exemplo e o buscador alertou para datas/tempos verbais inconsistentes nas páginas de preço.
- Lista exata de subtipos de mídia aceitos em grupo (áudio, figurinha, documento): não detalhada nos extratos.

---

## 4. Coexistência (app + API no mesmo número): Groups API e sincronização de grupos do app

### Takeaway
Duas respostas, ambas negativas: (1) a **Groups API não está disponível** para número em coexistência; (2) os **grupos que existem no app não são sincronizados nem ecoados** para a API — nem no histórico, nem em tempo real. O que a coexistência entrega à API são conversas **1:1**: mensagens recebidas (webhook `messages`) e mensagens enviadas pelo app (webhook `smb_message_echoes`).

### Cited Findings
- [OFICIAL] **"Group chats: No change. Not supported. Group chats will not be synchronized."** (linha da tabela de funcionalidades: app sem mudança / Cloud API não suporta e não sincroniza). — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL] **"Groups are not available for WhatsApp Business app phone numbers and phone numbers onboarded to Multi-solution Conversations"**. — [Groups API (visão geral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL] O webhook `smb_message_echoes` "notifies you of messages sent via the WhatsApp Business app or a companion ('linked') device by a business customer who has been onboarded" por um provedor de solução; também dispara em edição e em apagamento (revoke) de mensagem enviada pelo app. — [smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [OFICIAL] Estrutura do eco: `entry → changes → value → message_echoes[]` com `from`, `to`, `to_user_id`, `id`, `timestamp`, `type` e o conteúdo; `to` é omitido quando o telefone do usuário não está disponível (nesse caso vem o business-scoped user ID). O exemplo inclui mensagem de imagem com `mime_type` e `id`. — [smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [PARCEIRO] **"The smb_message_echoes webhook captures new messages sent by the business customer using the WhatsApp Business app after onboarding."** O exemplo mostra `to` como número de telefone simples. — [360dialog – Coexistence Webhooks](https://docs.360dialog.com/partner/onboarding/whatsapp-coexistence/coexistence-webhooks)
- [OFICIAL] Dispositivos conectados: até 4 clientes companheiros; todos suportados **exceto WhatsApp para Windows e WhatsApp para WearOS**; ao fazer o onboarding todos os companheiros são desvinculados e podem ser revinculados. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [PARCEIRO] Mensagens que passam por cliente companheiro não suportado não disparam `smb_message_echoes`. — [360dialog – Coexistence Webhooks](https://docs.360dialog.com/partner/onboarding/whatsapp-coexistence/coexistence-webhooks)
- [OFICIAL] Outras linhas da mesma tabela: listas de transmissão ficam desativadas (não se criam novas; as existentes viram somente leitura) e não são suportadas na Cloud API; Canais: sem mudança no app, não suportados na Cloud API; ferramentas comerciais (catálogo, pedidos, status): sem mudança no app, não suportadas na Cloud API. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL] Número em coexistência tem throughput fixo de 20 mensagens/s; exige WhatsApp Business app versão 2.24.17 ou superior. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [PARCEIRO] Número já ativo na API não pode ser convertido para coexistência, e o inverso também não. — [360dialog – Using WhatsApp App and Cloud API simultaneously](https://docs.360dialog.com/partner/waba-management/phone-number-and-hosting/using-whatsapp-app-and-cloud-api-simultaneously)
- [OFICIAL] Países: o changelog registra ampliações da coexistência — Índia (mai/2025); Austrália, Japão, Filipinas, Rússia, Coreia do Sul, Turquia, EEE/UE e Reino Unido; Nigéria e África do Sul em 15/05/2026. — [WhatsApp changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog); a página da Infobip ainda lista Nigéria e África do Sul como não suportadas (desatualizada) — [Infobip – WhatsApp Business App coexistence](https://www.infobip.com/docs/whatsapp/manage-integration/coexistence)
- [TERCEIRO] Brasil: fornecedores afirmam que o Brasil nunca esteve na lista de países não suportados e o classificam como "Full Coexistence Support". — [ConverZAP – WhatsApp Coexistence](https://converzap.com/en/blog/whatsapp-coexistence/); [Chakra – Coexistence Support by Country](https://chakrahq.com/product/whatsapp/tools/whatsapp-coexistence-support/)
- [TERCEIRO] Histórico: sincronização única de até ~6 meses/180 dias de conversas 1:1 (se a empresa optar por compartilhar); grupos ficam de fora. — [InstantReply – WhatsApp Coexistence: what actually syncs](https://www.instantreply.co/blog/whatsapp-coexistence-what-actually-syncs-2026); [GitHub – referência COEXISTENCE.md (não oficial)](https://github.com/bellopushon/whatsapp-cloud-api/blob/main/skills/whatsapp-cloud-api/references/COEXISTENCE.md)
- [TERCEIRO — autoria não identificada com precisão] Mensagens temporárias e de visualização única são desligadas nas conversas 1:1 após o onboarding em coexistência; a Cloud API "cannot read or reply inside WhatsApp groups". — entre os resultados: [Dualhook – Coexistence for developers](https://dualhook.com/whatsapp-coexistence-for-developers); [Kondo – WhatsApp Coexistence](https://www.trykondo.com/blog/whatsapp-coexistence)

### Inferences
- A referência oficial do `smb_message_echoes` não diz literalmente "somente 1:1", mas, combinada com "Group chats will not be synchronized" e com os parceiros, a leitura segura é: **mensagem postada em grupo pelo app não gera eco**.
- Risco prático para escritórios: se a recepção usa **WhatsApp Desktop para Windows** como dispositivo conectado, as mensagens enviadas por ali podem **não gerar eco**. Para o fluxo depender do eco, usar o celular ou o WhatsApp Web (navegador), que estão entre os companheiros suportados.
- Brasil: suportado na coexistência segundo fornecedores e por ausência nas listas históricas de exclusão; a elegibilidade final é verificada por número no momento do Embedded Signup.

### Gaps
- Frase oficial explícita "Brasil suportado na coexistência": não encontrada (só fontes de terceiros + ausência nas listas de exclusão).
- Se mensagens enviadas pelo app em coexistência têm algum custo: nenhum resultado tratou de cobrança de mensagens ecoadas.
- O buscador notou duas versões da página oficial de coexistência com tabelas ligeiramente diferentes (uma lista chamadas de voz/vídeo, localização em tempo real e perfil comercial como não suportados; a outra omite). Conferir a página viva.

---

## 5. Comunidades, Canais, Listas de transmissão e Status pela API oficial

### Takeaway
Nenhum desses é legível pela API oficial. **Canais**, **listas de transmissão** e **Status** aparecem como "não suportado" na Cloud API (doc de coexistência e parceiros). **Comunidades** não aparecem em nenhuma doc da Cloud API retornada — ausência total de suporte documentado.

### Cited Findings
- [OFICIAL] Listas de transmissão: desativadas na coexistência (somente leitura, sem novas listas) e não suportadas na Cloud API. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL] Canais: sem mudança no app; não suportados na Cloud API. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL] Status: aparece dentro da linha "ferramentas comerciais (catálogo, pedidos, status)" — sem mudança no app; não suportado na Cloud API. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [PARCEIRO] "Channels feature is available only on the WhatsApp Consumer App and WhatsApp Business App in the near term (no ETA for now)". — [360dialog – WhatsApp Channels](https://docs.360dialog.com/docs/whatsapp-marketing/driving-users-to-your-whatsapp-account/whatsapp-channels)
- [PARCEIRO] Recursos do app como Canais e Stories/Status não são sincronizados com a API. — [Infobip – WhatsApp Business App coexistence](https://www.infobip.com/docs/whatsapp/manage-integration/coexistence); [360dialog – Using WhatsApp App and Cloud API simultaneously](https://docs.360dialog.com/partner/waba-management/phone-number-and-hosting/using-whatsapp-app-and-cloud-api-simultaneously)
- [NÃO CONFIRMADO — fórum] Não há caminho oficial para grupos de comunidade: "no official path for community groups". — [Developer Community Forum](https://developers.facebook.com/community/threads/1084199161066371/)

### Inferences
- Comunidades (que agrupam grupos do app) herdam a limitação dos grupos do app: se nem o grupo simples é sincronizado, a comunidade também não é.

### Gaps
- Nenhuma fonte oficial menciona "Communities" pelo nome na Cloud API; a conclusão é por ausência de documentação, não por negativa explícita.

---

## 6. Alternativas oficialmente suportadas para levar a "nota interna" ao sistema

### Takeaway
Três caminhos funcionam com mecanismos documentados: **(a)** nota 1:1 do app do escritório para o número do(a) titular, lida por `smb_message_echoes` (o mais parecido com a ideia do grupo); **(b)** funcionário envia de outro número **para** o número do escritório (webhook `messages`); **(c)** segundo número só-API como caixa de "lançamentos" (o mais limpo e sem depender de coexistência). **(d)** "conversar comigo mesmo" não tem respaldo documental — não usar como base.

### Cited Findings
**(a) 1:1 do app do escritório → número do(a) titular, via `smb_message_echoes`**
- [OFICIAL] O eco cobre mensagens enviadas pelo WhatsApp Business app ou por dispositivo conectado de empresa em coexistência; o payload traz `from` (número do escritório), `to` (destinatário), `id`, `timestamp`, `type` e conteúdo (texto ou mídia com `id`/`mime_type`). — [smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [PARCEIRO] Confirma que o eco captura as novas mensagens enviadas pelo app após o onboarding e é entregue na URL de webhook do número. — [360dialog – Coexistence Webhooks](https://docs.360dialog.com/partner/onboarding/whatsapp-coexistence/coexistence-webhooks)
- [OFICIAL] Limites: WhatsApp para Windows e WearOS não são companheiros suportados; edição/apagamento também geram evento de eco. — [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/); [smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)

**(b) Funcionário envia de outro telefone/número PARA o número do escritório**
- [OFICIAL] O webhook `messages` "describes messages sent from a WhatsApp user to a business" (e os status das mensagens enviadas pela empresa). É o fluxo padrão de entrada. — [messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages)
- [OFICIAL — mudança de 2026] Identificação do remetente: além do telefone em `from`, a plataforma passou a expor business-scoped user IDs (BSUID); alguns campos de telefone podem vir omitidos quando o número do usuário não está disponível. — [Business-scoped user IDs](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/)

**(c) Segundo número dedicado, só na Cloud API ("lançamentos")**
- [OFICIAL] Mesmo mecanismo de (b): toda mensagem enviada por um usuário ao número chega no webhook `messages`. — [messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages)
- [OFICIAL] Mensagem **encaminhada**: as referências de texto e de imagem (e a de vídeo, mesmo padrão) incluem o objeto `context` com `forwarded: true` — presente só quando a mensagem foi encaminhada à empresa por um usuário, até 5 encaminhamentos — e `frequently_forwarded: true` para mais de 5. — [Text messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/text/); [Image messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/image)
- [OFICIAL] Imagem encaminhada chega como mensagem de imagem normal: objeto `image` com `caption`, `mime_type`, `sha256`, `id` e `url`, com as flags de encaminhamento em `context` ao lado. — [Image messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/image)
- [OFICIAL] Documento (PDF): o webhook dispara quando o usuário envia um documento; o exemplo traz `caption`, `filename` e `mime_type`. — [Document messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/document/)
- [PARCEIRO — outro provedor] Documentos recebidos trazem a referência de mídia e o nome do arquivo informado pelo remetente; tratar o nome apenas como rótulo. — [Bird – Receiving WhatsApp documents](https://bird.com/docs/guides/whatsapp/receiving-whatsapp/documents)
- [OFICIAL] Entrega de webhooks: payload até 3 MB; a Meta reenvia falhas por até 7 dias, então podem ocorrer duplicatas (o receptor deve ser idempotente). — [WhatsApp webhooks](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/set-up-webhooks/)
- [OFICIAL — custo] Respostas automáticas dentro da janela de 24h são mensagens de serviço: desde 01/10/2026, gratuitas só até 1.000/mês por número. — [Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

**(d) Conversa "comigo mesmo" (message yourself)**
- [NÃO CONFIRMADO] Nenhuma fonte (oficial, parceiro ou terceiro) descreve se a conversa do número consigo mesmo é sincronizada ou ecoada na coexistência. A busca específica não retornou nada sobre "message yourself". — sem fonte; ver [smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/) (não menciona o caso)

### Inferences
- **(a) funciona em princípio e é o substituto direto do grupo**: para a API, o número pessoal do(a) titular é só mais um destinatário 1:1; o sistema filtra ecos cujo `to` seja esse número e interpreta o texto ("cliente X pagou R$ 500 em espécie"). Condições: número em coexistência via parceiro/Tech Provider, app inscrito no campo `smb_message_echoes`, envio pelo celular ou WhatsApp Web (não pelo app de Windows). Efeito colateral: o(a) titular recebe cada nota no WhatsApp pessoal. Recomenda-se filtrar também por um prefixo (ex.: "#pg") para não tratar conversa comum como lançamento, e lidar com eventos de edição/apagamento.
- **(b) funciona**, mas a nota aparece como conversa de entrada comum na caixa do escritório (no app, por causa da coexistência) e exige lista de remetentes autorizados (por telefone e, a partir de 2026, preparado para BSUID).
- **(c) é o desenho mais robusto**: independe de coexistência, de dispositivo e de quem digita; separa "lançamentos" do atendimento a clientes. Exige um número que não esteja registrado no app (a 360dialog indica que número de API não vira coexistência e vice-versa). Comprovantes encaminhados chegam como mídia normal + `context.forwarded`.
- Em **encaminhamento**, o `from` é de quem encaminhou (o funcionário), não do cliente original — a doc descreve a flag como "encaminhada à empresa por um usuário" e não expõe o autor original. Logo, o funcionário precisa identificar o cliente em legenda ou em mensagem de texto logo em seguida.
- Receber mensagens não aparece como item cobrado; só as respostas do sistema contam na franquia de 1.000 mensagens de serviço/mês.
- Uma variante "(c) + grupo da API" (criar o grupo pela Groups API no número dedicado) só seria possível com OBA — fora da realidade provável de um escritório pequeno.

### Gaps
- `context.forwarded` **especificamente em mensagens de documento**: confirmado para texto, imagem e vídeo; a página de documento retornou apenas `caption`/`filename`/`mime_type` no extrato. Testar com um PDF encaminhado real.
- Se a legenda original é preservada ao encaminhar mídia: não documentado nas fontes.
- (a) e (d) não foram testados na prática; (d) permanece sem qualquer documentação — tratar como "não suportado até prova em contrário".
- Não foi possível abrir as páginas oficiais diretamente (host bloqueado na sessão); liberar `developers.facebook.com` nas configurações de rede permitiria conferir as citações palavra por palavra.
