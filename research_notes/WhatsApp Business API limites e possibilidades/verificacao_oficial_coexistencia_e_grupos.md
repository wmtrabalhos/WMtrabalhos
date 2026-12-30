# Verificação oficial (páginas lidas ao vivo) — coexistência do WhatsApp Business app e Groups API

> **Data da leitura:** 30/12/2026. **Método:** 20 páginas de `developers.facebook.com` foram baixadas inteiras (HTTP 200, 1,5–4,6 MB cada), convertidas em texto e pesquisadas localmente. **Toda citação entre aspas abaixo foi copiada do texto da página viva**, não de trecho de buscador.
> **Marcação:** [OFICIAL – PÁGINA LIDA] + um dos três status: **CONFIRMADO NA PÁGINA** · **NÃO ENCONTRADO NA PÁGINA** · **DIVERGENTE** (com o que a página realmente diz).
> **Datas de atualização exibidas nas páginas:** coexistência "Updated: Dec 7, 2026"; `smb_message_echoes`, `history`, `smb_app_state_sync`, Group management, Group messaging, Webhooks for Groups e Group messages webhook "Updated: Nov 4, 2026"; Groups API (visão geral) "Updated: Oct 15, 2026"; Groups Get started e FAQ "Updated: May 21, 2026"; Groups pricing "Updated: Sep 10, 2026"; Groups error codes "Updated: Jun 16, 2026"; Official Business Accounts "Updated: Dec 21, 2026"; WhatsApp Business app login "Updated: Oct 29, 2026"; In-App Signup "Updated: Jul 3, 2026"; changelog — entrada mais recente "Dec 23, 2026".
> **O que NÃO foi relido nesta rodada** (continua valendo só o que as notas anteriores dizem, com base em buscador): página geral de preços, página de mídia (validade de URL/ID), páginas separadas de `edit`/`revoke`, Business-scoped user IDs, Standby webhooks, "Onboarding changes" e todas as fontes de parceiros (hosts ainda bloqueados).

## 1. Tabela de recursos da coexistência: linha de grupos e lista completa do que é não suportado / desativado / não sincronizado

### Takeaway
A tabela "Feature comparison" da página viva confirma, palavra por palavra, que conversas em grupo ficam fora da Cloud API ("Not supported." / "Group chats will not be synchronized."), e a referência do webhook `history` acrescenta uma segunda frase oficial: mensagens de grupo não entram no histórico. A tabela tem 12 linhas; duas delas não constavam das notas anteriores (ferramentas de mensagens — inclusive etiquetas e respostas rápidas — e perfil comercial, ambas "Not supported." na Cloud API). Comunidades não aparecem na página.

### Cited Findings
Cabeçalho da tabela (três colunas): "Existing feature on the WhatsApp Business App" | "Changes to features on the WhatsApp Business App after onboarding to Cloud API" | "Is the WhatsApp Business app feature supported on Cloud API?". Todas as linhas abaixo: [OFICIAL – PÁGINA LIDA] — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)

| Recurso (texto da página) | Mudança no app (texto da página) | Cloud API (texto da página) | Status da alegação anterior |
|---|---|---|---|
| "Individual (1:1) chats" | "Message Edit/Revoke is now supported." | "Supported." / "All chat messages in the most recent 6 months can be synchronized." / "Messages sent and received are mirrored between the Cloud API and WhatsApp Business app." | CONFIRMADO NA PÁGINA |
| "Contacts" | "No change." | "Supported." / "All contacts with a WhatsApp number can be synchronized." | CONFIRMADO NA PÁGINA |
| "Group chats" | "No change." | "Not supported." / "Group chats will not be synchronized." | CONFIRMADO NA PÁGINA |
| "Disappearing messages" | "Disappearing messages will be turned off for all individual (1:1) chats" | "Not supported." | CONFIRMADO NA PÁGINA |
| "View once message" | "View once messages will be disabled for all individual (1:1) chats" | "Not supported." | CONFIRMADO NA PÁGINA |
| "Live location message" | "Live location messages will be disabled for all individual (1:1) chats" | "Not supported." | CONFIRMADO NA PÁGINA |
| "Broadcast lists" | "Broadcast lists will be disabled." / "Business will not be able to create new Broadcast lists." / "Existing Broadcast lists will become read-only." | "Not supported." | CONFIRMADO NA PÁGINA |
| "Voice and video calls" | "No change." | "Not supported." | CONFIRMADO NA PÁGINA |
| "Business tools (for example, catalog, orders, status)" | "No change." | "Not supported." | CONFIRMADO NA PÁGINA |
| "Messaging tools (for example, marketing messages, greeting message, away message, quick replies, labels)" | "No change." | "Not supported." | **NOVO** — linha não registrada nas notas anteriores |
| "Business profile (for example, business name, address, website)" | "No change." | "Not supported." | **NOVO** — as notas anteriores citavam "perfil comercial" só como possível diferença entre versões da página |
| "Channels" | "No change." | "Not supported." | CONFIRMADO NA PÁGINA |

- [OFICIAL – PÁGINA LIDA] **CONFIRMADO NA PÁGINA (frase adicional, decisiva)** — o histórico também exclui grupos: "Messages that are part of a group chat will not be included." — [Meta: history webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/history/) (a mesma frase, em minúsculas, está na seção "History" da página de coexistência).
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — "Communities": a palavra não aparece na página de coexistência nem nas páginas de webhooks e de grupos lidas (a única ocorrência de "community" é um texto de exemplo de descrição de grupo). — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] **CONFIRMADO NA PÁGINA** — "Status" aparece apenas dentro da linha "Business tools (for example, catalog, orders, status)". — mesma página.
- [OFICIAL – PÁGINA LIDA] **DIVERGENTE (dúvida das notas anteriores resolvida)** — as notas diziam que podiam existir duas versões da tabela (uma sem chamadas, localização e perfil). A página viva de 07/12/2026 traz **todas** essas linhas (chamadas, localização em tempo real, perfil comercial e ferramentas de mensagens). — mesma página.

### Inferences
- A ideia "grupo criado no app para o sistema ler" fica fechada por duas frases oficiais independentes: grupos não são sincronizados em tempo real (tabela) e não entram no histórico (`history`).
- Etiquetas, respostas rápidas, mensagem de saudação/ausência e catálogo continuam funcionando no app, mas a Cloud API não os enxerga — agora com fonte oficial (antes só parceiro).

### Gaps
- Enquetes, reações, figurinhas, eventos, contatos e localização fixa: a tabela não os menciona.
- Comunidades: ausência total de menção; não há negativa explícita.

## 2. `smb_message_echoes`, `history` e `smb_app_state_sync`: tipos ecoados, restrição de destinatário, payload real

### Takeaway
A referência oficial do eco lista como tipos "text, image, video, document, revoke, and edit" — **áudio não está na lista** — e o gatilho diz que o eco dispara quando o negócio envia mensagem "to a WhatsApp user or another business", sem nenhuma restrição sobre quem é o destinatário. O histórico cobre 180 dias, só se o negócio aceitar compartilhar, com mídia apenas dos últimos 14 dias; os contatos chegam por `smb_app_state_sync` com ações `add`/`remove`.

### Cited Findings

**`smb_message_echoes`**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — definição: "The smb_message_echoes webhook notifies you of messages sent via the WhatsApp Business app or a companion (“linked”) device by a business customer who has been onboarded to Cloud API via a solution provider." — [Meta: smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [OFICIAL – PÁGINA LIDA] **CONFIRMADO NA PÁGINA, com redação mais forte que a das notas** — gatilhos (seção "Triggers", três itens): (1) "A business customer with a WhatsApp Business app phone number, who has been onboarded by a partner, sends a message using the WhatsApp Business app or a companion device to a WhatsApp user or another business." (2) "A business customer revokes (deletes) a previously sent message using the WhatsApp Business app." (3) "A business customer edits a previously sent message using the WhatsApp Business app." **Não há, na página, nenhuma condição sobre o destinatário** (não precisa ser cliente, contato salvo nem ter escrito antes). — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — tipos: "Supported values include text, image, video, document, revoke, and edit." **Áudio/voz, figurinha, localização e contatos: NÃO ENCONTRADOS na lista.** A página não diz que a lista é fechada (usa "include") e remete a "See Sending messages for examples of payloads for each message type." — mesma página.
- [OFICIAL – PÁGINA LIDA] DIVERGENTE (detalhe) — a seção `smb_message_echoes` embutida na página de coexistência **não traz lista de tipos**; lá o gatilho é: "A business customer uses the WhatsApp Business app or supported companion device to message a WhatsApp user." (note "supported companion device"). — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — obrigação do integrador: "Each time a business sends a message with one of these apps, it triggers an smb_message_echoes webhook, which you must digest and display in the contact message thread history in your app." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — campos: `contacts[]` (`profile.username`, `wa_id`, `user_id`, `parent_user_id`) e `message_echoes[]` com `from`, `to`, `to_user_id`, `to_parent_user_id`, `id`, `timestamp`, `type` e o objeto com o nome do tipo. Sobre `to`: "This is the same value returned by the API as the input value when sending a message to a WhatsApp user." e "wa_id and to are omitted when the user has adopted a username and their phone number is unavailable." — [Meta: smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [OFICIAL – PÁGINA LIDA] **Exemplo oficial de eco de texto (cópia literal da página; substitui o "esqueleto reconstruído" das notas anteriores):**
```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "102290129340398",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "15550783881",
              "phone_number_id": "106540352242922"
            },
            "contacts": [
              {
                "wa_id": "16505551234",
                "user_id": "US.13491208655302741918"
              }
            ],
            "message_echoes": [
              {
                "from": "15550783881",
                "to": "16505551234",
                "to_user_id": "US.13491208655302741918",
                "id": "wamid.HBgLMTY0NjcwNDM1OTUVAgARGBIyNDlBOEI5QUQ4NDc0N0FCNjMA",
                "timestamp": "1739321024",
                "type": "text",
                "text": {
                  "body": "Here's the info you requested! https://www.meta.com/quest/quest-3/"
                }
              }
            ]
          },
          "field": "smb_message_echoes"
        }
      ]
    }
  ]
}
```
  — [Meta: smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — exemplos de `revoke` ("The revoke object contains the original_message_id of the message being deleted.") e de `edit` (legenda de imagem editada; o objeto `edit` traz `original_message_id` e `message` com `context.id`, `type: "image"` e `image` com `caption`, `mime_type`, `sha256`, `id`, `url`). **DIVERGENTE (detalhe):** a página tem três exemplos — texto, revoke e edit; **não há exemplo de eco de imagem ou documento "novo"**, só o de imagem editada. — mesma página.

**`history`**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "The history webhook is used to synchronize the WhatsApp Business app chat history of a business customer onboarded by a solution provider." — [Meta: history webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/history/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — janela: "describing all messages sent or received within 180 days of the time when the business was onboarded onto Cloud API"; fases "phase 0: day 0 through day 1", "phase 1: day 1 through day 90", "phase 2: day 90 through day 180"; "If there is no chat history available for a given phase, no corresponding webhooks will be sent." (a tabela da página de coexistência fala em "the most recent 6 months"). — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — mídia: "Media messages will not include media asset IDs. Instead, additional history webhooks containing media message asset IDs will be sent separately, but only for media messages sent within 14 days of onboarding." Na tabela de parâmetros (`media_placeholder`): "but only if the message was sent within the last two weeks of your query". — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — é opcional para o negócio: gatilho 2 "...but the customer has declined to share their chat history"; na página de coexistência: "If the business chose not to share their messaging history with you, a history webhook with error code 2593109 will be triggered instead." — [Meta: history webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/history/); [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — uma vez só e prazo: "After you onboard the business customer, you have 24 hours to synchronize their contacts and messaging history, otherwise they must be offboarded and complete the flow again." e, em cada passo de sincronização, "You can only perform this step once. If you need to perform it again, the customer must first offboard, then complete the Embedded Signup flow again." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — parâmetros `phase`, `chunk_order`, `progress` ("A value of 100 indicates that synchronization is complete."); status de mensagem com valores que incluem DELIVERED, ERROR, PENDING, PLAYED (os exemplos mostram também READ). — [Meta: history webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/history/)
- [OFICIAL – PÁGINA LIDA] DIVERGENTE (inconsistência entre duas páginas oficiais, sem impacto no caso) — sobre `phase`, a referência diz "A value of 2 indicates that the current phase is complete."; a página de coexistência diz "It does not tell you that a phase is complete." — [history](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/history/) vs. [coexistência](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)

**`smb_app_state_sync`**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "The smb_app_state_sync webhook is used for synchronizing contacts of WhatsApp Business app users who have been onboarded via a solution provider."; quatro gatilhos (sincronização pedida pelo parceiro; contato adicionado; removido; editado); ações: "add — Indicates the WhatsApp Business app user added or edited a contact." e "remove — Indicates the WhatsApp Business app user removed a contact."; telefone do contato "Omitted if the user has adopted a username and their phone number is unavailable." — [Meta: smb_app_state_sync webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_app_state_sync/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — os quatro campos a assinar (texto da página): "account_update", "history — describes past messages your client has sent or received", "smb_app_state_sync — describes your client’s current and new contacts", "smb_message_echoes — describes any new messages your client sends with the WhatsApp Business app after onboarding". — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)

**Edição e exclusão feitas pelo cliente**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "A WhatsApp user edits a previously sent message within 15 minutes after being sent." e "A WhatsApp user revokes a previously sent message within two days after being sent." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)

### Inferences
- A alternativa "nota em conversa 1:1 do app do escritório para um segundo número" fica **mais bem amparada** do que nas notas anteriores: a página diz textualmente que o eco dispara para mensagem enviada "to a WhatsApp user or another business". Texto é o tipo com exemplo oficial; imagem, vídeo e documento estão na lista de tipos.
- **Áudio (nota de voz) enviado pelo app continua sem garantia documental de eco.** O valor de status "PLAYED" no histórico sugere que mensagens de áudio existem na sincronização histórica, mas isso não prova o eco em tempo real.
- O eco usa o mesmo formato de mídia da Cloud API (`id`, `url`, `mime_type`, `sha256` aparecem no exemplo de edição de imagem), o que indica que a mídia de um eco se baixa pelo mecanismo comum — inferência, a página não descreve o download.

### Gaps
- Áudio/voz, figurinha, localização, contato no eco: não documentado — só teste real resolve.
- Como baixar a mídia de um eco: não descrito na página.
- Páginas separadas de `edit` e `revoke` (frase "aka Coexistence" atribuída à página de revoke nas notas anteriores) não foram relidas nesta rodada.

## 3. Aparelhos conectados não suportados (WhatsApp para Windows, WearOS) e a conversa "comigo mesmo"

### Takeaway
As quatro frases sobre aparelhos conectados estão na página exatamente como citadas, e há uma quinta, nova, sobre texto substituto exibido em aparelho não suportado. A frase oficial sobre "não gerar webhook" refere-se a **usuários do WhatsApp (clientes)** que escrevem de cliente não suportado; para mensagens **enviadas pelo negócio**, a página só diz que o eco dispara no app ou em "supported companion device". A conversa "comigo mesmo" não é mencionada em nenhuma das páginas lidas.

### Cited Findings
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Businesses can link up to four WhatsApp “companion” clients to their WhatsApp Business app account on other devices (described as “linked devices” in our Help Center)." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "All companion clients are supported, except for WhatsApp for Windows and WhatsApp for WearOS." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Once a business customer onboards to Cloud API with an existing WhatsApp Business app account and number, all companion apps will be unlinked from the account, and the business can then re-link any supported companion apps." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "WhatsApp users who use an unsupported companion client to message an onboarded business can do so, but the message will not trigger messages webhooks, so the business won’t be able to mirror the message in their own app." — mesma página.
- [OFICIAL – PÁGINA LIDA] **NOVO** — "Messages sent from an onboarded business (by any means) that are viewed in an unsupported companion device will appear with placeholder text, instructing the WhatsApp user to view the message in their primary device." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA, **mas em outra página do que as notas indicavam (DIVERGENTE quanto à fonte)** — erro 131060: "If you onboard a business customer with a WhatsApp Business app phone number, you may receive an unsupported messages webhook with error code 131060. This is expected and can occur in the following scenarios:"; "First-time messaging: A WhatsApp user messages your business for the first time. [...] The error typically resolves within a few seconds, after which WhatsApp delivers messages normally."; "Unsupported companion device: A WhatsApp user with an unsupported companion device sends or receives a message to or from your business."; "If you receive this webhook, instruct the business to check the WhatsApp Business app for the message." Tudo isso está na seção "Errors" da página de coexistência. Na página geral de códigos de erro, **a sequência "131060" não aparece** (NÃO ENCONTRADO NA PÁGINA). — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/); [Meta: error codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — frase literal "mensagens enviadas pelo negócio a partir de aparelho não suportado não geram eco" (nas notas, vinha de parceiro). O que a página oficial diz é o gatilho restrito a "the WhatsApp Business app or supported companion device". — mesma página.
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — "message yourself", "yourself", "self-chat", "note to self": zero ocorrências no corpo das páginas de coexistência, `smb_message_echoes`, `history`, `smb_app_state_sync`, reconexão, WhatsApp Business app login, In-App Signup, Groups (visão geral, get started, management, messaging, FAQ) e Official Business Accounts. — [Meta: smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)

### Inferences
- Como o gatilho oficial do eco fala em "supported companion device", a leitura segura continua sendo: mensagem enviada pelo escritório a partir do WhatsApp para Windows não gera eco. Usar celular ou WhatsApp Web.
- O erro 131060 tem dois cenários oficiais (primeira mensagem de um contato e aparelho não suportado); nos dois a mensagem fica visível no app, mas não chega íntegra ao sistema. É um buraco de captura reconhecido pela própria Meta.
- "Comigo mesmo": segue sem qualquer respaldo documental; não usar como base.

### Gaps
- Nenhuma frase oficial trata do caso "negócio envia de aparelho não suportado" de forma explícita.

## 4. Pré-condições e regras de operação (versão do app, dias de uso, aparelhos, 14 dias, 20 mps, preço, troca de aparelho, selo azul)

### Takeaway
Tudo o que as notas atribuíam à Meta foi confirmado na página viva; a lista de requisitos tem cinco itens (dois não registrados antes). **Não existe, na página oficial, regra de "número ativo há N dias"** nem restrição a mensagens de marketing/inbox do Meta Business Suite — isso segue sendo só de parceiro. A incompatibilidade com o selo azul agora tem fonte oficial: a Meta não concede OBA a números do WhatsApp Business app.

### Cited Findings
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — seção "Requirements", cinco itens: "The business customer must use WhatsApp Business app version 2.24.17 or higher."; "You must already be a Solution Partner or Tech Provider."; "You must know how to use Cloud API."; "Your webhook callback must be able to successfully accept and digest webhooks."; "You must use Embedded Signup with session logging." (os itens 3 e 5 não estavam nas notas). — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — qualquer regra de tempo mínimo de uso do número ("7 dias", "30 dias" etc.), restrição "marketing messages must not be enabled" ou "not connected to the Meta Business Suite inbox". No corpo da página, as únicas menções a prazos em dias são: cerca de 14 e 30 dias de inatividade, 180 e 14 dias do histórico e "two days" para apagar mensagem. — mesma página.
- [OFICIAL – PÁGINA LIDA] Observação — requisitos parecidos com os do parceiro existem **apenas** na página do fluxo beta "WhatsApp Business app login": "They use the latest version of the WhatsApp Business app."; "They have not added their phone number as a WhatsApp account on any Facebook Page."; "They have not added their phone number to any business portfolio. This means that they have not set up the number as a WhatsApp account in Inbox in Meta Business Suite, and they have not onboarded the number to coexistence or Cloud API." — [Meta: WhatsApp Business app login](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/whatsapp-business-app-login/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — vazão: "To remain compatible with the WhatsApp Business app, business phone numbers that are in use with both the WhatsApp Business app and Cloud API have a fixed throughput of 20 mps." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — preço: "After a business customer has been onboarded to Cloud API, messages sent by the business via the WhatsApp Business app will continue to be free, but messages sent via Cloud API will be subject to Cloud API pricing." A página remete a um PDF "API Solutions for WhatsApp Business App Users pricing explainer" (não lido). — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — janela de atendimento: "Messages sent from the WhatsApp Business app are not subject to the customer service window and do not create, extend, or affect Cloud API conversation windows or Cloud API pricing." **NOVO:** "If a WhatsApp user messages a business customer just before the business customer is onboarded onto Cloud API, the business customer can only respond with a template message, since WhatsApp opened no customer service window." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — inatividade: "COMPANION_INACTIVITY (companion device inactive for approximately 30 days), PRIMARY_INACTIVITY (primary device inactive for approximately 14 days), USER_RE_REGISTERED (your client re-registered on a new device)"; na referência: "PRIMARY_INACTIVITY — The primary device was inactive for approximately 14 days." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/); [Meta: account_update webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/account_update/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — "13 dias" (número de parceiro). A Meta diz "approximately 14 days". — mesmas páginas.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — desconexão: "You cannot use the Deregister API to deregister a business phone number from Cloud API if it is already in use with both Cloud API and the WhatsApp Business app."; o cliente desconecta "navigating to the Settings > Account > Business Platform and clicking the Disconnect Account button"; isso gera `account_update` com evento PARTNER_REMOVED e, possivelmente, `disconnection_info`. — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — troca de aparelho/re-registro: "When a client onboarded via coexistence changes devices or re-registers their WhatsApp Business app, their Cloud API companion is automatically offboarded."; "If they do not opt out, reonboarding [...] runs automatically in the background and typically completes within a few minutes."; "Pause any pending Cloud API message sends for this client, as they fail while reonboarding is in progress."; "Only the Cloud API companion is restored. Other companion devices (such as WhatsApp Web) must be manually re-linked by your client."; "A different partner must not establish a coexistence connection for the same WhatsApp account during the reconnection window. If this occurs, WhatsApp clears your client’s reonboarding eligibility." — [Meta: Reconnect offboarded coexistence clients](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/reconnect-offboarded-coexistence-clients/)
- [OFICIAL – PÁGINA LIDA] **CONFIRMADO NA PÁGINA — agora com fonte oficial (antes só parceiro)** — selo azul: "We do not grant OBA status to business employees, test accounts, and WhatsApp Business app phone numbers." Critérios de OBA: "The business must be registered on the WhatsApp Business Platform for at least 30 days."; "The business portfolio that owns the number has been verified through Business Verification."; "The business phone number’s display name has been approved." — [Meta: Official Business Accounts](https://developers.facebook.com/documentation/business-messaging/whatsapp/official-business-accounts)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — sincronização: "advise them to keep the WhatsApp Business app open to facilitate the synchronization process"; ao registrar o cliente, "skip the phone number registration step, as the number is already registered"; conferência por `is_on_biz_app` = true e `platform_type` = CLOUD_API. — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — novo modelo de contas: "Meta converts their existing WhatsApp Business account into a backward-compatible Messaging account."; "Embedded Signup does not create a partner-specific Messaging account for coexistence." — mesma página.

### Inferences
- A regra de "7 dias de uso" deve ser tratada como exigência/recomendação do parceiro (360dialog), não como regra documentada da Meta.
- Como a Meta não concede OBA a números do WhatsApp Business app e a Groups API exige OBA, um número em coexistência fica barrado da Groups API por dois caminhos oficiais ao mesmo tempo.
- "Meta Verified" não é mencionado em nenhuma das páginas lidas; a compatibilidade desse selo com a coexistência continua sem fonte oficial.

### Gaps
- Página geral de preços e o PDF de preços da coexistência não foram lidos nesta rodada (a mudança de 01/10/2026 foi confirmada pela página de preços de grupos e pelo changelog — ver seções 7 e 8).
- Retenção do selo Meta Verified na coexistência: sem fonte oficial.

## 5. Países: lista de suportados/não suportados na página viva — o Brasil é suportado?

### Takeaway
**A página viva de coexistência não tem lista de países** (nem de suportados, nem de excluídos) e não cita o Brasil. O que existe são entradas de changelog que foram liberando países que antes estavam bloqueados; o Brasil não aparece em nenhuma delas. Não há frase oficial "Brasil suportado", nem qualquer exclusão oficial do Brasil para coexistência.

### Cited Findings
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — as palavras "country/countries" e "Brazil" não aparecem no corpo da página de coexistência. — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] **NOVO — data oficial de lançamento (lacuna das notas resolvida)** — changelog, 11/02/2025: "Added ability for solution providers to onboard WhatsApp Business app users via Embedded Signup (aka “Coexistence”)." — [Meta: changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — changelog, 05/05/2025: "Solution providers can now onboard WhatsApp Business app users who have a WhatsApp Business app phone number with an India country dialing code." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA, **com a data que faltava** — changelog, 23/10/2025: "The following countries/regions are now supported for Coexistence in Embedded Signup:" Australia, Japan, Philippines, Russia, South Korea, Turkey, European Economic Area (EEA), European Union (EU), United Kingdom (UK). — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — changelog, **15/04/2026**: "WhatsApp Business app phone numbers from Nigeria and South Africa are now supported when onboarding WhatsApp Business app users via Embedded Signup." **DIVERGENTE:** o arquivo `grupos_e_alternativas.md` dizia 15/05/2026; a data correta é 15/04/2026 (como no outro arquivo). — mesma página.
- [OFICIAL – PÁGINA LIDA] Atenção para não confundir — a página "In-App Signup" lista o Brasil como **não disponível**, mas trata de outro recurso (links de adesão para receber mensagens), não de coexistência: "The In-App Signup API is available in all markets with the following exceptions due to Meta policy and/or local regulation:" European Economic Area, United Kingdom, Brazil, Japan, South Korea, Nigeria, South Africa, Turkey. — [Meta: In-App Signup](https://developers.facebook.com/documentation/business-messaging/whatsapp/in-app-signup/)

### Inferences
- Como as entradas oficiais de liberação citam Índia, Austrália, Japão, Filipinas, Rússia, Coreia do Sul, Turquia, EEE/UE, Reino Unido, Nigéria e África do Sul, e o Brasil não está entre elas, o mais provável é que o Brasil nunca tenha estado bloqueado para coexistência. É inferência por ausência; a confirmação final é o próprio onboarding do número +55.
- A página viva ter removido qualquer lista de exclusão é coerente com a afirmação de parceiros de que todos os países passaram a ser aceitos após abril/2026 — mas a Meta não escreve isso com essas palavras.

### Gaps
- Não existe frase oficial "Brazil is supported" nem lista oficial vigente de países para coexistência.
- A lista original de países bloqueados no lançamento (fev/2025) não está mais na página viva.

## 6. Quem pode fazer o onboarding: só via Solution Partner / Tech Provider com Embedded Signup?

### Takeaway
Sim, pelo que as páginas dizem: o único fluxo documentado é o Embedded Signup operado por quem já é Solution Partner ou Tech Provider. Não há, nas páginas lidas, caminho de autoatendimento pelo painel da Meta. O fluxo novo "WhatsApp Business app login" (sem conta do Facebook) é beta, restrito a testadores e depende de liberação por gerente de parceiro. A página "In-App Signup" **não** é um caminho de entrada na coexistência.

### Cited Findings
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "You can configure Embedded Signup to allow business customers to onboard using their existing WhatsApp Business app account and phone number." e, nos requisitos, "You must already be a Solution Partner or Tech Provider." e "You must use Embedded Signup with session logging." — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — as referências dos webhooks descrevem sempre um negócio "onboarded to Cloud API via a solution provider" / "onboarded by a partner". — [Meta: smb_message_echoes webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "On v5, WhatsApp Business app onboarding is on by default, so featureType is not needed. To opt out, add { name: "whatsapp_business_app_onboarding", enabled: false } to features." Em versões anteriores usa-se `"featureType": "whatsapp_business_app_onboarding"`. — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — fluxo beta: "WhatsApp Business app login is in beta. [...] This document is for the exclusive use of beta testers and is not intended for general distribution."; "WhatsApp Business app login lets your business customers onboard to coexistence without a Facebook account."; "Send your Facebook Login for Business configuration ID to your partner manager or partner engineer for allowlisting."; "Onboarding pauses when the beta test concludes." — [Meta: WhatsApp Business app login](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/whatsapp-business-app-login/)
- [OFICIAL – PÁGINA LIDA] **DIVERGENTE** — as notas levantavam a hipótese de "In-App Signup" ser um caminho novo de entrada pelo próprio app. A página diz outra coisa: "In-App Signup lets you create opt-in deep links that WhatsApp users can click to subscribe to your messages." Não tem relação com coexistência e não está disponível no Brasil. — [Meta: In-App Signup](https://developers.facebook.com/documentation/business-messaging/whatsapp/in-app-signup/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — frase literal "coexistence is only available through a Solution Partner/Tech Provider" ou qualquer menção a onboarding direto pelo negócio sem parceiro. — [Meta: Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/)

### Inferences
- Para um escritório pequeno, o caminho prático é contratar um parceiro (BSP/Tech Provider) que ofereça Embedded Signup em v4/v5 com coexistência; o fluxo beta sem Facebook não é algo com que se possa contar.
- Os ecos e o histórico vão para o app do parceiro que fez o onboarding ("you must digest and display"); o escritório depende do parceiro para repassar esses eventos ao seu sistema.

### Gaps
- Se o próprio escritório pode se registrar como Tech Provider e auto-onboardar: não tratado nas páginas lidas.

## 7. Groups API: indisponibilidade para números do app/coexistência, elegibilidade, limites, entrada de participantes, grupos criados fora da API, webhook, tipos e preço

### Takeaway
Todas as alegações oficiais sobre a Groups API foram confirmadas na página viva: não vale para números do WhatsApp Business app, exige OBA, 8 participantes, 10.000 grupos por número, entrada só por link de convite. Três frases novas reforçam que a API só enxerga grupos criados por ela ("you cannot manually add participants"; o `group_id` é "a group made using the Groups API"; o endpoint só cria grupos novos). O requisito de "100 mil conversas" citado por parceiro **não está** nas páginas oficiais.

### Cited Findings

**Indisponibilidade para números do app / coexistência**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Groups are not available for WhatsApp Business app phone numbers and phone numbers onboarded to Multi-solution Conversations." (seção "Limits"). — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — pré-requisito: "Your business number is in use with Cloud API (not the WhatsApp Business app)." — [Meta: Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — erro 131215: "This phone number is not eligible to access Groups APIs" / "Groups APIs are only available for eligible phone numbers. Check eligibility for Groups APIs in our documentation". — [Meta: Groups API error codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/error-codes/)

**Elegibilidade**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "The Groups API is now open to all businesses with an Official Business Account (OBA)." e "To qualify for groups features, your business must be an Official Business Account (OBA)." **DIVERGENTE (detalhe):** a página exibe "Updated: Oct 15, 2026", não 16/06/2026. — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — limite de mensagens ("100,000"/"100K") ou verificação de empresa como requisito próprio da Groups API: não aparecem na visão geral nem no Get started. A única condição escrita é OBA (que, por sua vez, exige verificação de empresa — ver seção 4). — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/); [Meta: Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)
- [OFICIAL – PÁGINA LIDA] **NOVO (lacuna das notas resolvida)** — países: "Groups is available in all countries Cloud API is available in." — [Meta: Groups API FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — demais pré-requisitos: webhook configurado; app assinando `group_lifecycle_update`, `group_participants_update`, `group_settings_update`, `group_status_update`; app assinado na Messaging account do número; permissão `whatsapp_business_messaging`. — [Meta: Get started with Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/get-started/)

**Limites**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Quick facts": "Max group participants: 8"; "Supported message types: Text, media, text-based templates, and media-based templates"; "Max groups you can create: 10,000 per business number"; "Max Cloud API businesses per group: 1". — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL – PÁGINA LIDA] **NOVO** — erros úteis: 131020 "Cannot send messages to single member groups."; 131204 "Group participant size exceeds limit."; 131211 "Reached the limit for the maximum number of groups that can be created for this number."; 131214 "Group creation is temporarily disabled due to excessive marketing messages sent by the Messaging account in customer service window over the past 7 days."; 131041 "The group was not found, either because it doesn’t exist or you are not a member." — [Meta: Groups API error codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/error-codes/)

**Como os participantes entram**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Groups are an invite-only experience where participants join using a group invite link you send them." — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL – PÁGINA LIDA] **CONFIRMADO NA PÁGINA (frase literal que faltava)** — "Since you cannot manually add participants to the group, simply send a message with your invite link to WhatsApp users who you would like to join the group." — [Meta: Group management](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "The business phone number used to create the group is always added to the group as the creator and admin."; remoção: "Maximum 8 participants."; "If a participant is removed from a group, they can no longer join the group via an invite link."; "Once an invite link is reset, all previous invite links will become invalid."; grupos com aprovação de entrada via `join_approval_mode` = `approval_required`. — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — FAQ, motivos para não conseguir entrar: "The invite link might have been deleted."; "You removed the participant from the group previously."; "The group is already full." — [Meta: Groups API FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/)

**Grupos criados fora da API**
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — frase literal "groups created outside the API cannot be used/added" (nem na FAQ, que tem só quatro perguntas: apagar grupo, não conseguir entrar, como enviar o link, países). — [Meta: Groups API FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/)
- [OFICIAL – PÁGINA LIDA] **NOVO (o mais perto de uma frase literal)** — definição do `group_id`: "The string identifier of a group made using the Groups API." — [Meta: Group messages webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/group/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — a criação é `POST /<BUSINESS_PHONE_NUMBER_ID>/groups` com `subject`, `description`, `join_approval_mode`; `GET /<BUSINESS_PHONE_NUMBER_ID>/groups` devolve "a list of active groups for a given business phone number"; ao enviar, "The to field now supports the group ID that is obtained when using the Groups API." Não existe endpoint de "entrar" em grupo existente. — [Meta: Group management](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/reference/); [Meta: Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/)

**Webhook de mensagem de participante**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "The message object includes a group_id field to indicate this is a group message. The from field in the message object and the contact object point to the same participant who sends this message." Item `messages[]` do exemplo oficial (cópia literal dos campos): `"from": "<GROUP_PARTICIPANT_PHONE_NUMBER>"` (omitido se o telefone não estiver disponível), `"from_user_id": "<BSUID>"`, `"from_parent_user_id": "<PARENT_BSUID>"`, `"group_id": "<GROUP_ID>"`, `"id": "<WHATSAPP_MESSAGE_ID>"`, `"timestamp": "<WEBHOOK_TRIGGER_TIMESTAMP>"`, `"text": { "body": "<MESSAGE_BODY>" }`, `"type": "text"`; campo do webhook: `"field": "messages"`. — [Meta: Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — tipo não suportado: `"type": "unsupported"` com `"code": 130501`, `"message": "Message type is not currently supported"`, `"title": "Unsupported message type"`. — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — entrada de participante: webhook `group_participants_update` com `"type": "group_participants_add"`, `"reason": "invite_link"` e `added_participants[]` (`wa_id`, `user_id`, `parent_user_id`, `username`). — [Meta: Webhooks for Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/webhooks/)

**Tipos suportados e não suportados**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — não suportados: "Calling", "Disappearing messages", "View-once", "Auth", "Commerce messages", "Interactive messages"; ações não suportadas: "Admin hide group participant list", "Edit message", "Delete message"; "The Calling API is not supported in groups." — [Meta: Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/)
- [OFICIAL – PÁGINA LIDA] **NÃO ENCONTRADO NA PÁGINA** — detalhamento dos subtipos de "media" (áudio, documento, imagem, figurinha): as palavras não aparecem na visão geral, na página de mensagens de grupo nem na referência do webhook de grupo. — [Meta: Group messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/)

**Preço**
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Groups API uses Cloud API’s per-message pricing model to determine if a given message is billable. However, you are charged each time a billable message is delivered to someone in the group." — [Meta: Groups API Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/pricing/)
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "As of October 1, 2026, utility messages sent within an open group customer service window are charged, and non-template messages are free only while the business phone number is within its free tier. The 1,000-message free tier is shared with 1:1 service messages for the same business phone number, and each group send consumes one unit per delivered recipient." — mesma página.
- [OFICIAL – PÁGINA LIDA] CONFIRMADO NA PÁGINA — "Messaging rates for Groups API are the same as per-messaging pricing rates for 1 to 1 messaging." — mesma página.

### Inferences
- O veredito das notas se mantém e fica mais sólido: (1) grupo do app não é lido pela coexistência; (2) a Groups API recusa número do WhatsApp Business app; (3) a Meta não dá OBA a número do WhatsApp Business app; (4) a API só conhece grupos que ela mesma criou (o `group_id` é definido assim e não há como adicionar participantes nem "entrar" em grupo existente).
- Mesmo num número só-API com OBA, um "grupo de lançamentos" precisaria de pelo menos mais um participante além do próprio número (erro 131020: "Cannot send messages to single member groups."), e esse participante só entraria pelo link de convite.

### Gaps
- Não existe frase oficial literal dizendo "grupos existentes não podem ser adotados"; a conclusão vem das quatro evidências acima.
- Subtipos de mídia aceitos em grupo não são detalhados.
- Não verificado se a empresa pode sair do grupo ou transferir a administração.

## 8. Changelog oficial: entradas de 2026 (em especial outubro–dezembro) que mudam coexistência ou grupos

### Takeaway
O changelog vivo tem entradas até 23/12/2026 (41 datas distintas desde 01/10/2026). **Nenhuma entrada do 4º trimestre muda o que a coexistência sincroniza, a exclusão de grupos ou a regra "Groups API não vale para número do app".** As mudanças do trimestre são de borda: Embedded Signup v2/v3 descontinuados (15/10), v5 com coexistência ligada por padrão (20/10), documentação de BSUID nos webhooks de coexistência e grupos (04/11), novos códigos de erro do Embedded Signup (16–17/11), subtipo `free_tier` na cobrança (18/11) e retirada do PIN de duas etapas como requisito de OBA (21/12). Várias datas das notas anteriores precisam de correção.

### Cited Findings
Todas: [OFICIAL – PÁGINA LIDA] — [Meta: changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog)

**Outubro–dezembro de 2026 (entradas que tocam coexistência, grupos ou OBA)**
- 15/10/2026 — "v2 and v3 deprecated. Requests for v2, v3 or their public preview versions, and requests with no version or an invalid one, are served as v4." e "v2 WABA-only sharing (featureType: "only_waba_sharing") keeps working until November 16, 2026, then is served as v4." **DIVERGENTE:** as notas diziam que o changelog citava 08/10/2026; a data no changelog e no aviso das páginas é **15/10/2026**, e vale para v2 **e v3**.
- 15/10/2026 — Groups API: "Added support for marking group messages as read. [...] marking a group message as read doesn’t mark earlier messages in the group as read, so mark each group message individually." (repete, com mais detalhe, a entrada de 14/05/2026).
- 20/10/2026 — "v5 and v5-public-preview available. WhatsApp Business app onboarding is on by default with an opt-out, sessionInfoVersion is no longer used, and the session info object adds messaging_account_ids, primary_waac_ids and is_on_biz_app." (**NOVO**)
- 04/11/2026 — BSUID e username documentados em "Groups webhooks and API" e "Coexistence webhooks: smb_message_echoes, history, and smb_app_state_sync". (**NOVO**)
- 16/11/2026 — "Added new Embedded Signup error codes with more specific messages for phone number, verification code, and WhatsApp Business app number errors. For example, a number that is already registered on WhatsApp now returns 3441069 or 3441070 instead of 2494064." 17/11/2026 — mais códigos, inclusive para "connecting a WhatsApp Business app account". (**NOVO**)
- 18/11/2026 — "Added a free_tier value to the subtype field in the pricing object of status messages webhooks." (**NOVO**)
- 07/12/2026 — Conversation Routing: "On eligible accounts that don’t use coexistence, if automatic routing setup is allowed, enabling Meta Business Agent can create or join an Alternate Routing group" (aqui "group" é grupo de roteamento, não grupo de WhatsApp). (**NOVO**)
- 21/12/2026 — "Removed the two-step verification PIN requirement from Official Business Account eligibility for eligible Cloud API phone numbers on the new WhatsApp account model." (**NOVO**)

**Restante de 2026 — conferência das datas das notas**
- 03/02/2026 — CONFIRMADO: "Cloud API Groups are now available to all businesses with an Official Business Account."
- 04/02/2026 — CONFIRMADO: "Added account_offboarded and account_reconnected webhooks for Coexistence."
- 03/04/2026 — **NOVO/complemento:** `disconnection_info` com "BUSINESS_DOWNGRADE, PRIMARY_INACTIVITY, or COMPANION_INACTIVITY"; 20/04/2026 — mais três motivos: ACCOUNT_DISCONNECTED, CHANGE_NUMBER, USER_RE_REGISTERED ("part of a gradual rollout").
- 15/04/2026 — CONFIRMADO: Nigéria e África do Sul.
- 14/05/2026 — CONFIRMADO: marcar mensagens de grupo como lidas.
- 18/05/2026 — **DIVERGENTE:** o guia "Reconnect offboarded coexistence clients" foi adicionado em **18/05/2026** (as notas associavam o guia a 04/02/2026; nessa data entraram só os webhooks).
- 12/06/2026 — CONFIRMADO: "Added from_user_id and from_parent_user_id to the coexistence edit and revoke messages webhooks payloads, and added smb_message_echoes examples showing messages edited or revoked by the business customer using the WhatsApp Business app."
- 04/08/2026 — **DIVERGENTE (data):** "Added the Standby Webhooks page." está em 04/08/2026, não 05/08.
- 03/09/2026 — **DIVERGENTE (data):** "Embedded Signup now enters the Coexistence flow automatically when Coexistence is enabled and the number is already in use with the WhatsApp Business app" está em **03/09/2026**, não 08/09; "The rollout is in progress".
- 10/09/2026 — CONFIRMADO: páginas de preço (inclusive de grupos) atualizadas "for the October 1, 2026 service and utility pricing changes".
- 22/09/2026 — CONFIRMADO: coexistência atualizada para o novo modelo de contas; "The Coexistence setup guide now requires you to subscribe to account_update".
- 29–30/09/2026 — CONFIRMADO (indiretamente): franquia mensal de mensagens de serviço e regras vigentes desde 01/10/2026.
- **NÃO ENCONTRADO NA PÁGINA** — entrada de 31/08/2026 sobre o guia beta "WhatsApp Business app login" (as buscas por "Business app login", "beta guide" e "Facebook account" no changelog de 2026 não devolveram essa entrada). A página do guia existe e está marcada como beta (ver seção 6).

**2025 (datas que faltavam nas notas)**
- 11/02/2025 — lançamento da coexistência (ver seção 5). 05/05/2025 — Índia. 29/09/2025 — "Added a Coexistence onboarding guide to MM Lite." 06/10/2025 — CONFIRMADO: "Introducing WhatsApp Groups API, which enables programmatic creation and management of groups on WhatsApp." 23/10/2025 — países liberados. 25/11/2025 — "The following messages event webhooks are now supported for Coexistence in Embedded Signup: Edit messages, Revoke messages" (**NOVO**).

### Inferences
- Em 30/12/2026 a documentação oficial descreve o mesmo quadro das notas anteriores; as conclusões de arquitetura não mudam. O que muda é a qualidade da prova (páginas lidas) e algumas datas.
- O parceiro escolhido precisa estar em Embedded Signup v4 ou v5 (v2/v3 já não existem desde 15/10/2026).

### Gaps
- A leitura do changelog foi por filtro de palavras-chave ("coexist", "business app", "group(s)", "smb_", "echo", "history webhook", "companion", "official business", além de buscas pontuais); entradas de outubro–dezembro que não contenham nenhum desses termos não foram lidas uma a uma.
- A página geral de preços não foi relida; valores por mensagem para o Brasil continuam não verificados.
