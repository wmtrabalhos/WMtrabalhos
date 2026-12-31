// CATÁLOGO DE ERROS
// Cada erro tem um código formado pela ETAPA + um número (ex.: A3-02).
// A letra e o primeiro número dizem em que etapa o problema aconteceu;
// o campo "arquivo" diz onde mexer. A tabela de docs/CODIGOS-DE-ERRO.md
// é gerada a partir deste arquivo (npm run docs:erros).

export const ETAPAS = {
  A1: { processo: 'A — Recebimento', nome: 'Entrada (painel e WhatsApp)' },
  A2: { processo: 'A — Recebimento', nome: 'Arquivo (guarda do comprovante)' },
  A3: { processo: 'A — Recebimento', nome: 'Leitura (dados do comprovante)' },
  A4: { processo: 'A — Recebimento', nome: 'Conferência (favorecido, código Pix, agendamento)' },
  A5: { processo: 'A — Recebimento', nome: 'Vínculo (de qual cliente é)' },
  A6: { processo: 'A — Recebimento', nome: 'Hipótese (entra em amarelo)' },
  A7: { processo: 'A — Recebimento', nome: 'Decisão (confirmar, negar, reabrir, corrigir)' },
  A8: { processo: 'A — Recebimento', nome: 'Recibo (emitir para o cliente)' },
  B1: { processo: 'B — Clientes', nome: 'Ficha do cliente' },
  B2: { processo: 'B — Clientes', nome: 'Saldo' },
  B3: { processo: 'B — Clientes', nome: 'Contador e alerta' },
  C1: { processo: 'C — Caixa', nome: 'Saídas' },
  C2: { processo: 'C — Caixa', nome: 'Balanço do mês e painel' },
  D1: { processo: 'D — Acesso', nome: 'Senha, sessão e bloqueio de aparelhos' },
  D2: { processo: 'D — Acesso', nome: 'Ajustes' },
  Z0: { processo: 'Z — Base', nome: 'Roteador (pedidos do painel)' },
  Z1: { processo: 'Z — Base', nome: 'Banco de dados (gaveta)' },
};

const A = 'src/processos/a-recebimento/';
const B = 'src/processos/b-clientes/';
const C = 'src/processos/c-caixa/';
const D = 'src/processos/d-acesso/';

// http: código de resposta. texto: o que a pessoa vê. causa: o que costuma provocar.
export const CATALOGO = {
  // ---------- A1 Entrada
  'A1-01': { http: 400, arquivo: A + 'a1-entrada-painel.js', texto: 'Nenhum arquivo foi enviado.', causa: 'O pedido chegou sem o campo "arquivo".' },
  'A1-02': { http: 400, arquivo: A + 'a1-entrada-painel.js', texto: 'Informe o valor e a data do pagamento.', causa: 'Lançamento manual sem valor ou sem data.' },
  'A1-10': { http: 403, arquivo: A + 'a1-entrada-whatsapp.js', texto: 'Verificação do WhatsApp recusada.', causa: 'O token de verificação enviado pela Meta não é igual ao WHATSAPP_TOKEN_VERIFICACAO.' },
  'A1-11': { http: 401, arquivo: A + 'a1-entrada-whatsapp.js', texto: 'Assinatura do WhatsApp inválida.', causa: 'O cabeçalho X-Hub-Signature-256 não confere com o WHATSAPP_SEGREDO_APP.' },
  'A1-12': { http: 503, arquivo: A + 'a1-entrada-whatsapp.js', texto: 'O WhatsApp ainda não foi configurado.', causa: 'Faltam as variáveis WHATSAPP_* na hospedagem.' },
  'A1-13': { http: 502, arquivo: A + 'a1-entrada-whatsapp.js', texto: 'Não foi possível baixar o arquivo do WhatsApp.', causa: 'Token de acesso vencido, mídia com mais de 7 dias ou falha da Meta.' },
  'A1-14': { http: 400, arquivo: A + 'a1-entrada-whatsapp.js', texto: 'Aviso do WhatsApp em formato inesperado.', causa: 'O corpo recebido não é o JSON descrito na documentação da Meta.' },
  // ---------- A2 Arquivo
  'A2-01': { http: 413, arquivo: A + 'a2-arquivo.js', texto: 'O arquivo é grande demais (limite de 8 MB).', causa: 'Foto ou PDF acima do limite.' },
  'A2-02': { http: 415, arquivo: A + 'a2-arquivo.js', texto: 'Tipo de arquivo não aceito. Envie foto (JPG, PNG, WebP) ou PDF.', causa: 'O conteúdo do arquivo não é imagem nem PDF.' },
  'A2-03': { http: 404, arquivo: A + 'a2-arquivo.js', texto: 'Comprovante não encontrado.', causa: 'O arquivo pedido não existe no banco.' },
  'A2-04': { http: 400, arquivo: A + 'a2-arquivo.js', texto: 'O arquivo chegou vazio.', causa: 'Envio interrompido ou arquivo com 0 bytes.' },
  // ---------- A3 Leitura
  'A3-01': { http: 503, arquivo: A + 'a3-leitor-claude.js', texto: 'A leitura automática não está configurada. Preencha os dados à mão.', causa: 'Falta a chave ANTHROPIC_API_KEY na hospedagem.' },
  'A3-02': { http: 502, arquivo: A + 'a3-leitor-claude.js', texto: 'A leitura automática não respondeu. Tente ler de novo ou preencha à mão.', causa: 'Falha de rede ou do serviço de leitura.' },
  'A3-03': { http: 502, arquivo: A + 'a3-leitura.js', texto: 'A leitura voltou em formato inesperado. Tente ler de novo ou preencha à mão.', causa: 'A resposta do leitor não seguiu o formato pedido.' },
  'A3-05': { http: 502, arquivo: A + 'a3-leitor-claude.js', texto: 'A chave da leitura automática foi recusada.', causa: 'ANTHROPIC_API_KEY inválida, revogada ou sem crédito.' },
  'A3-06': { http: 429, arquivo: A + 'a3-leitor-claude.js', texto: 'Muitas leituras ao mesmo tempo. Aguarde um minuto e tente de novo.', causa: 'Limite de uso do serviço de leitura.' },
  // ---------- A6 Hipótese
  'A6-01': { http: 404, arquivo: A + 'a6-hipotese.js', texto: 'Lançamento não encontrado.', causa: 'O id pedido não existe.' },
  // ---------- A7 Decisão
  'A7-02': { http: 400, arquivo: A + 'a7-decisao.js', texto: 'Escolha o cliente antes de confirmar.', causa: 'Confirmação sem cliente vinculado.' },
  'A7-03': { http: 400, arquivo: A + 'a7-decisao.js', texto: 'Informe o valor antes de confirmar.', causa: 'Valor vazio ou zero.' },
  'A7-04': { http: 400, arquivo: A + 'a7-decisao.js', texto: 'Informe a data do pagamento antes de confirmar.', causa: 'Data vazia ou inválida.' },
  'A7-05': { http: 409, arquivo: A + 'a7-decisao.js', texto: 'Este lançamento já foi decidido. Reabra antes de mudar.', causa: 'Tentativa de confirmar, negar ou corrigir algo que não está mais em amarelo.' },
  'A7-06': { http: 409, arquivo: A + 'a7-decisao.js', texto: 'Este lançamento ainda está a confirmar; não há o que reabrir.', causa: 'Reabertura de algo que já está em amarelo.' },
  'A7-07': { http: 400, arquivo: A + 'a7-decisao.js', texto: 'Valor ou data em formato inválido.', causa: 'Correção com valor que não é dinheiro ou data que não existe.' },
  // ---------- A8 Recibo
  'A8-01': { http: 409, arquivo: A + 'a8-recibo.js', texto: 'Só dá para emitir recibo de pagamento confirmado (verde).', causa: 'Pedido de recibo de um lançamento amarelo ou vermelho.' },
  'A8-02': { http: 400, arquivo: A + 'a8-recibo.js', texto: 'Este pagamento não tem cliente. Escolha o cliente antes de emitir o recibo.', causa: 'Lançamento confirmado cujo cliente foi apagado ou nunca foi escolhido.' },
  // ---------- B1 Ficha
  'B1-01': { http: 400, arquivo: B + 'b1-ficha.js', texto: 'Informe o nome do cliente.', causa: 'Nome vazio.' },
  'B1-02': { http: 404, arquivo: B + 'b1-ficha.js', texto: 'Cliente não encontrado.', causa: 'O id pedido não existe.' },
  'B1-03': { http: 409, arquivo: B + 'b1-ficha.js', texto: 'Já existe um cliente com esse nome. Diferencie o nome (ex.: acrescente o assunto).', causa: 'Dois clientes ativos com o mesmo nome confundem o vínculo automático.' },
  'B1-04': { http: 400, arquivo: B + 'b1-ficha.js', texto: 'Confira os campos: valor combinado, parcela, dia de vencimento (1 a 31) e dias de alerta.', causa: 'Algum campo numérico da ficha está fora do formato.' },
  // ---------- C1 Saídas
  'C1-01': { http: 400, arquivo: C + 'c1-saidas.js', texto: 'Informe descrição, valor e data da saída.', causa: 'Campo obrigatório vazio ou inválido.' },
  'C1-02': { http: 404, arquivo: C + 'c1-saidas.js', texto: 'Saída não encontrada.', causa: 'O id pedido não existe.' },
  // ---------- C2 Balanço
  'C2-01': { http: 400, arquivo: C + 'c2-balanco.js', texto: 'Mês inválido.', causa: 'O mês deve vir como AAAA-MM.' },
  // ---------- D1 Acesso
  'D1-01': { http: 503, arquivo: D + 'd1-acesso.js', texto: 'A instalação não foi liberada.', causa: 'Falta a variável CHAVE_INSTALACAO na hospedagem.' },
  'D1-02': { http: 403, arquivo: D + 'd1-acesso.js', texto: 'Chave de instalação incorreta.', causa: 'A chave digitada não é igual à CHAVE_INSTALACAO.' },
  'D1-03': { http: 400, arquivo: D + 'd1-acesso.js', texto: 'A senha precisa ter pelo menos 10 caracteres.', causa: 'Senha curta.' },
  'D1-04': { http: 409, arquivo: D + 'd1-acesso.js', texto: 'A ferramenta já foi instalada.', causa: 'Já existe uma senha cadastrada.' },
  'D1-05': { http: 401, arquivo: D + 'd1-acesso.js', texto: 'Senha incorreta.', causa: 'Senha digitada não confere.' },
  'D1-06': { http: 429, arquivo: D + 'd1-acesso.js', texto: 'Muitas tentativas. Aguarde 15 minutos.', causa: 'Cinco senhas erradas seguidas.' },
  'D1-07': { http: 401, arquivo: D + 'd1-acesso.js', texto: 'Entre de novo com a sua senha.', causa: 'Sessão inexistente, vencida ou bloqueada.' },
  'D1-08': { http: 403, arquivo: D + 'd1-acesso.js', texto: 'Pedido recusado por segurança.', causa: 'Faltou o cabeçalho X-GFKN que o painel envia em toda alteração.' },
  'D1-09': { http: 409, arquivo: D + 'd1-acesso.js', texto: 'A ferramenta ainda não foi instalada.', causa: 'Tentativa de entrar antes de criar a senha.' },
  // ---------- D2 Ajustes
  'D2-01': { http: 400, arquivo: D + 'd2-ajustes.js', texto: 'Confira os ajustes: os documentos devem ser CPF ou CNPJ, e o alerta deve ser de 1 dia ou mais.', causa: 'Campo dos ajustes fora do formato.' },
  // ---------- Z Base
  'Z0-01': { http: 500, arquivo: 'src/roteador.js', texto: 'Algo deu errado do nosso lado. O erro foi registrado nas Ocorrências.', causa: 'Erro não previsto no código.' },
  'Z0-02': { http: 400, arquivo: 'src/roteador.js', texto: 'O pedido chegou incompleto.', causa: 'Corpo do pedido não é JSON válido.' },
  'Z0-03': { http: 404, arquivo: 'src/roteador.js', texto: 'Endereço não encontrado.', causa: 'Rota inexistente.' },
  'Z1-01': { http: 500, arquivo: 'src/base/gaveta-d1.js', texto: 'O banco de dados não respondeu.', causa: 'Falha no D1 ou banco não vinculado (binding DB).' },
  'Z1-02': { http: 409, arquivo: 'src/base/colecoes.js', texto: 'Este registro já existe.', causa: 'Tentativa de criar duas vezes o mesmo id ou o mesmo código de transação.' },
};

export class Falha extends Error {
  constructor(codigo, detalhe) {
    const item = CATALOGO[codigo];
    super(item ? item.texto : 'Erro ' + codigo);
    this.name = 'Falha';
    this.codigo = codigo;
    this.etapa = codigo.split('-')[0];
    this.http = item ? item.http : 500;
    this.arquivo = item ? item.arquivo : null;
    this.detalhe = detalhe ? String(detalhe).slice(0, 500) : null;
  }
}

export function falha(codigo, detalhe) {
  throw new Falha(codigo, detalhe);
}

// Guarda o erro na lista de Ocorrências (tela Ajustes), sem nunca derrubar o fluxo.
export async function registrarOcorrencia(amb, erro, contexto) {
  try {
    const codigo = erro instanceof Falha ? erro.codigo : 'Z0-01';
    const agora = amb.agora().toISOString();
    await amb.gaveta.gravar('ocorrencias', {
      id: 'oco_' + agora.replace(/\D/g, '') + Math.random().toString(36).slice(2, 6),
      criado_em: agora,
      codigo,
      etapa: codigo.split('-')[0],
      arquivo: CATALOGO[codigo] ? CATALOGO[codigo].arquivo : null,
      mensagem: erro && erro.message ? String(erro.message).slice(0, 300) : 'erro sem mensagem',
      detalhe: erro instanceof Falha ? erro.detalhe : String((erro && erro.stack) || erro).slice(0, 800),
      contexto: contexto ? String(contexto).slice(0, 200) : null,
    });
  } catch (_) {
    // se nem o registro funcionar, não há o que fazer aqui
  }
}
