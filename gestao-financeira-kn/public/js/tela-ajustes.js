// PAINEL — PROCESSO D (ACESSO): ajustes do escritório, recibo, WhatsApp, segurança e ocorrências (erros).
//
// REGRA DESTA TELA: não existe botão "Salvar". Cada campo é gravado sozinho, assim que muda
// (ao sair do campo ou logo depois de parar de digitar), e mostra ao lado "Salvando…" e "Salvo".
// Antes havia um botão para cada bloco, e um valor digitado num bloco se perdia quando só o
// botão do outro bloco era clicado.
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, instanteBR, avisar, mostrarErro, perguntar, campo, botao, vazio, juntar } from './ui.js';
import { blocoInstalar } from './instalar.js';

// Gravações em fila (uma por vez, na ordem). A tela espera a fila antes de ler os ajustes de novo,
// para nunca mostrar um valor antigo a quem troca de aba logo depois de digitar.
let fila = Promise.resolve();
function gravar(corpo) {
  const p = fila.then(() => api('PUT', '/api/ajustes', corpo));
  fila = p.catch(() => {});
  return p;
}
// Campos alterados que ainda esperam a pessoa parar de digitar.
const pendentes = new Set();
// Grava agora o que estava pendente e espera terminar. O painel chama isto antes de desenhar
// qualquer tela: trocar de aba logo depois de digitar nunca perde nem mostra valor antigo.
export async function ajustesGravados() {
  for (const enviar of [...pendentes]) enviar();
  await fila;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const enviar of [...pendentes]) enviar(); });

const TEXTO_DO_ESTADO = { digitando: 'Alterado…', salvando: 'Salvando…', salvo: 'Salvo', erro: 'Não salvou' };
function marcador() {
  const no = el('span', { class: 'estado-campo', role: 'status', 'aria-live': 'polite' });
  let relogio = null;
  no.marcar = (estado, detalhe) => {
    clearTimeout(relogio);
    no.className = 'estado-campo ' + estado;
    no.textContent = detalhe || TEXTO_DO_ESTADO[estado] || '';
    if (estado === 'salvo') relogio = setTimeout(() => { no.classList.add('some'); }, 4000);
  };
  return no;
}

// Campo que se grava sozinho. "montar" recebe o valor e devolve só o pedaço dos ajustes que muda.
function campoQueSalva(rotulo, entrada, dica, montar, { validar, depois } = {}) {
  const estado = marcador();
  const ler = () => (entrada.type === 'checkbox' ? entrada.checked : entrada.value);
  let gravado = ler();
  let relogio = null;
  let vez = 0;
  const enviar = async () => {
    clearTimeout(relogio); relogio = null;
    pendentes.delete(enviar);
    const valor = ler();
    if (valor === gravado) { if (estado.classList.contains('digitando')) estado.marcar('salvo'); return; }
    const problema = validar ? validar(valor) : null;
    if (problema) { estado.marcar('erro', problema); return; }
    const minha = ++vez;
    estado.marcar('salvando');
    try {
      const r = await gravar(montar(valor));
      gravado = valor;
      if (minha === vez) estado.marcar('salvo');
      if (depois) { depois(r, entrada); gravado = ler(); }
    } catch (e) {
      if (minha === vez) estado.marcar('erro');
      mostrarErro(e);
    }
  };
  entrada.addEventListener('input', () => { estado.marcar('digitando'); pendentes.add(enviar); clearTimeout(relogio); relogio = setTimeout(enviar, entrada.type === 'checkbox' ? 0 : 700); });
  entrada.addEventListener('change', enviar);
  entrada.addEventListener('blur', enviar);
  if (entrada.type === 'checkbox') return el('label', { class: 'marcar' }, entrada, el('span', {}, rotulo), estado);
  return el('label', { class: 'campo-grupo' }, el('span', { class: 'rotulo' }, rotulo, estado), entrada, dica ? el('small', { class: 'dica', text: dica }) : null);
}

const soNumeros = (x) => String(x || '').replace(/\D/g, '');
const comDDI = (x) => { const d = soNumeros(x); return d ? (d.length <= 11 ? '55' : '') + d : ''; };
// CPF (11 dígitos), CNPJ (14) ou CPF já guardado em parte (***.111.222-**)
const documentoCompleto = (x) => { const d = soNumeros(x); return d.length === 11 || d.length === 14 || (/\*/.test(String(x)) && d.length === 6); };

export async function telaAjustes(area) {
  await ajustesGravados(); // nada pendente antes de ler
  const [aj, etapas, ocorrencias, entradas] = await Promise.all([
    api('GET', '/api/ajustes'), api('GET', '/api/etapas'), api('GET', '/api/ocorrencias'), api('GET', '/api/entradas')]);
  const semSenha = ctx.estado && ctx.estado.sem_senha;

  juntar(area, el('div', { class: 'cabeca-tela' }, el('h1', { text: 'Ajustes' }),
    el('span', { class: 'selo-salva' }, icone('certo'), 'Tudo o que você muda aqui é salvo na hora')));

  // ----- Escritório
  const nome = el('input', { class: 'campo', type: 'text', maxlength: '80', value: aj.nome_escritorio });
  const alerta = el('input', { class: 'campo campo-curto', type: 'number', inputmode: 'numeric', min: '1', max: '3650', step: '1', value: aj.alerta_dias });
  const exemplo = el('small', { class: 'dica' });
  const escreverExemplo = () => {
    const n = Number(alerta.value);
    exemplo.textContent = Number.isInteger(n) && n >= 1
      ? `Hoje: o aviso acende quando um cliente com saldo em aberto passa de ${n} dia${n === 1 ? '' : 's'} sem pagamento confirmado. Vale para todos; cada cliente pode ter um prazo próprio na ficha.`
      : 'Digite quantos dias (1 ou mais).';
  };
  alerta.addEventListener('input', escreverExemplo);
  escreverExemplo();
  const grupoAlerta = campoQueSalva('Avisar quando um cliente ficar sem pagar por (dias)', alerta, null,
    (v) => ({ alerta_dias: Number(v) }),
    { validar: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 3650 ? null : 'Digite um número de dias (1 ou mais)') });
  juntar(grupoAlerta, exemplo);

  // ----- Contas favorecidas: gravadas juntas, assim que todas as linhas preenchidas têm CPF ou CNPJ
  let favorecidos = aj.favorecidos.map((f) => ({ ...f }));
  const listaFav = el('div', { class: 'lista-editavel' });
  const estadoFav = marcador();
  let relogioFav = null;
  const preenchida = (f) => !!(String(f.apelido || '').trim() || String(f.nome || '').trim() || String(f.documento || '').trim());
  async function salvarFav() {
    clearTimeout(relogioFav); relogioFav = null;
    pendentes.delete(salvarFav);
    const linhas = favorecidos.filter(preenchida);
    if (linhas.some((f) => !documentoCompleto(f.documento))) { estadoFav.marcar('erro', 'Falta o CPF ou CNPJ de uma conta. Ainda não salvo.'); return; }
    estadoFav.marcar('salvando');
    try {
      const r = await gravar({ favorecidos: linhas.map((f) => ({ apelido: f.apelido, nome: f.nome, documento: f.documento })) });
      // o CPF volta guardado só em parte; troca na tela o que não está sendo digitado agora
      linhas.forEach((f, i) => {
        if (!r.favorecidos[i]) return;
        f.documento = r.favorecidos[i].documento;
        if (f.campoDoc && document.activeElement !== f.campoDoc) f.campoDoc.value = f.documento;
      });
      estadoFav.marcar('salvo');
    } catch (e) { estadoFav.marcar('erro'); mostrarErro(e); }
  }
  const mexeuFav = () => { estadoFav.marcar('digitando'); pendentes.add(salvarFav); clearTimeout(relogioFav); relogioFav = setTimeout(salvarFav, 900); };
  function desenharFav() {
    listaFav.replaceChildren(...favorecidos.map((f, i) => {
      const entrada = (chave, dica, limite) => el('input', { class: 'campo', type: 'text', placeholder: dica, maxlength: limite, value: f[chave] || '',
        oninput: (e) => { f[chave] = e.target.value; mexeuFav(); }, onblur: () => { if (relogioFav) salvarFav(); } });
      f.campoDoc = entrada('documento', 'CPF ou CNPJ', '20');
      return el('div', { class: 'linha-editavel' },
        entrada('apelido', 'Apelido (ex.: conta do escritório)', '40'),
        entrada('nome', 'Nome como aparece no comprovante', '120'),
        f.campoDoc,
        el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Remover conta', onclick: () => { favorecidos.splice(i, 1); desenharFav(); salvarFav(); } }, icone('lixo')));
    }));
    if (!favorecidos.length) juntar(listaFav, vazio('Nenhuma conta cadastrada. Sem isso, a ferramenta não consegue avisar quando um pagamento foi para outra conta.'));
  }
  desenharFav();

  juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'Escritório' }),
    campoQueSalva('Nome que aparece no topo', nome, null, (v) => ({ nome_escritorio: v }),
      { depois: (r) => { document.querySelectorAll('[data-nome-escritorio]').forEach((n) => { n.textContent = r.nome_escritorio; }); } }),
    grupoAlerta,
    el('h3', {}, 'Contas que recebem os pagamentos ', estadoFav),
    el('p', { class: 'explica', text: 'A ferramenta compara o favorecido de cada comprovante com estas contas. Se o dinheiro foi para outra, aparece um aviso grave. O CPF é guardado só em parte.' }),
    listaFav,
    el('div', { class: 'linha-botoes' },
      el('button', { class: 'botao', type: 'button', onclick: () => { favorecidos.push({ apelido: '', nome: '', documento: '' }); desenharFav(); const n = listaFav.querySelectorAll('.linha-editavel'); n[n.length - 1].querySelector('input').focus(); } }, icone('mais'), 'Adicionar conta'))));

  // ----- Recibo (etapa A8): quem assina e o texto padrão
  const rec = aj.recibo;
  const entradaRec = (valor, dica, limite) => el('input', { class: 'campo', type: 'text', maxlength: limite, placeholder: dica, value: valor || '' });
  const mostrarSaldo = el('input', { type: 'checkbox', checked: rec.mostrar_saldo });
  juntar(area, el('section', { class: 'bloco' },
    el('h2', {}, icone('recibo'), ' Recibo'),
    el('p', { class: 'explica', text: 'Estes dados saem em todos os recibos. O recibo é emitido na janela de um pagamento confirmado (verde), no botão "Emitir recibo".' }),
    el('div', { class: 'par' },
      campoQueSalva('Quem assina o recibo', entradaRec(rec.emitente_nome, aj.nome_escritorio, '120'), 'Em branco, sai o nome do escritório.', (v) => ({ recibo: { emitente_nome: v } })),
      campoQueSalva('Registro profissional', entradaRec(rec.emitente_registro, 'Ex.: OAB/UF 000.000', '60'), 'Opcional.', (v) => ({ recibo: { emitente_registro: v } }))),
    el('div', { class: 'par' },
      campoQueSalva('CPF ou CNPJ de quem assina', entradaRec(rec.emitente_documento, 'Opcional', '20'), 'O CPF é guardado e impresso só em parte (***.000.000-**); o CNPJ sai inteiro.', (v) => ({ recibo: { emitente_documento: v } }),
        { validar: (v) => (!String(v).trim() || documentoCompleto(v) ? null : 'CPF tem 11 números e CNPJ tem 14'),
          depois: (r, entrada) => { if (document.activeElement !== entrada) entrada.value = r.recibo.emitente_documento; } }),
      campoQueSalva('Cidade', entradaRec(rec.cidade, 'Ex.: São Paulo/SP', '80'), 'Sai antes da data: "Cidade, 30 de dezembro de 2026".', (v) => ({ recibo: { cidade: v } }))),
    campoQueSalva('Texto padrão do "referente a"', entradaRec(rec.referente_padrao, 'honorários advocatícios', '120'), 'O assunto do cliente e a observação do pagamento entram depois deste texto. Dá para trocar em cada recibo.', (v) => ({ recibo: { referente_padrao: v } }),
      { depois: (r, entrada) => { if (document.activeElement !== entrada) entrada.value = r.recibo.referente_padrao; } }),
    campoQueSalva('Escrever no recibo quanto já foi pago e quanto falta', mostrarSaldo, null, (v) => ({ recibo: { mostrar_saldo: v } }))));

  // ----- WhatsApp
  const remetentes = el('textarea', { class: 'campo', rows: '3', placeholder: 'Um número por linha, com DDD. Ex.: 11 98765-4321' });
  remetentes.value = aj.whatsapp.remetentes.join('\n');
  const dona = el('input', { class: 'campo', type: 'tel', maxlength: '20', placeholder: 'Ex.: 11 91234-5678', value: aj.whatsapp.numero_dona });
  juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'WhatsApp' }),
    el('p', { class: 'explica', text: 'A entrada pelo WhatsApp só funciona depois que o número for ligado à API oficial da Meta (passo a passo em docs/PUBLICACAO.md). Enquanto isso, envie os comprovantes pelo botão "Enviar comprovante".' }),
    campoQueSalva('Quem pode mandar comprovantes para o número da ferramenta', remetentes, 'Mensagens de qualquer outro número são ignoradas e não são lidas.',
      (v) => ({ whatsapp: { remetentes: v.split(/[\n,;]+/).map(comDDI).filter((x) => x.length > 2) } })),
    campoQueSalva('Número da dona (modo coexistência)', dona, 'O que o escritório enviar pelo aplicativo para este número vira lançamento. Deixe vazio se não usar.',
      (v) => ({ whatsapp: { numero_dona: comDDI(v) } })),
    entradas.length ? el('details', { class: 'historico' }, el('summary', { text: `Mensagens recebidas (${entradas.length})` }),
      el('ul', {}, entradas.map((e) => el('li', {},
        el('strong', { text: { lancada: 'Virou lançamento', descartada: 'Descartada (não era comprovante)', erro: 'Erro', recebida: 'Em processamento' }[e.estado] || e.estado }),
        ` — ${instanteBR(e.criado_em)}${e.codigo && e.estado === 'erro' ? ' · código ' + e.codigo : ''} `,
        e.estado === 'erro' ? botao('Tentar de novo', async () => { await api('POST', `/api/entradas/${encodeURIComponent(e.id)}/reprocessar`); ctx.atualizar(); }, 'botao-pequeno') : null)))) : null));

  // ----- Segurança
  if (!semSenha) {
    const aparelhos = await api('GET', '/api/aparelhos');
    const atual = el('input', { class: 'campo', type: 'password', autocomplete: 'current-password' });
    const nova = el('input', { class: 'campo', type: 'password', autocomplete: 'new-password', minlength: '10' });
    juntar(area, el('section', { class: 'bloco' },
      el('h2', { text: 'Segurança' }),
      el('h3', { text: `Aparelhos conectados (${aparelhos.length})` }),
      el('ul', { class: 'lista-simples' }, aparelhos.map((a) => el('li', {}, el('span', { text: `${a.este ? 'Este aparelho' : 'Outro aparelho'} — entrou em ${instanteBR(a.criado_em)}` }), el('small', { text: a.aparelho || '' })))),
      el('div', { class: 'linha-botoes' },
        botao('Bloquear os outros aparelhos', async () => {
          const ok = await perguntar({ titulo: 'Bloquear os outros aparelhos?', texto: 'Use se perder o celular ou o computador. Todos os outros aparelhos são desconectados na hora; este continua.', sim: 'Bloquear', perigo: true });
          if (!ok) return;
          const r = await api('POST', '/api/aparelhos/bloquear-outros');
          avisar(`${r.encerradas} aparelho(s) desconectado(s).`, 'ok');
          ctx.atualizar();
        }, 'botao-perigo'),
        botao('Sair deste aparelho', async () => { await api('POST', '/api/sair'); location.reload(); }, '')),
      el('h3', { text: 'Trocar a senha' }),
      el('div', { class: 'par' }, campo('Senha atual', atual), campo('Senha nova (10 caracteres ou mais)', nova)),
      el('div', { class: 'linha-botoes' }, botao('Trocar a senha', async () => {
        await api('POST', '/api/senha', { senha_atual: atual.value, senha_nova: nova.value });
        atual.value = ''; nova.value = '';
        avisar('Senha trocada. Os outros aparelhos foram desconectados.', 'ok');
      }, ''))));
  }

  // ----- Instalar no celular (só na versão hospedada; ver public/js/instalar.js)
  const instalar = blocoInstalar({ aberto: true });
  if (instalar) juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'Aplicativo no celular' }),
    el('p', { class: 'explica', text: 'A ferramenta pode ficar na tela inicial do celular, com ícone próprio, e abrir em tela cheia. Não ocupa espaço com dados: tudo continua guardado no servidor.' }),
    instalar));

  // ----- Ocorrências: o código diz a etapa e o arquivo onde mexer
  juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'Ocorrências' }),
    el('p', { class: 'explica', text: 'Quando algo falha, fica registrado aqui com um código. A letra e o número dizem a etapa (por exemplo, A3 = leitura do comprovante) e o arquivo mostra onde está o código daquela etapa.' }),
    ocorrencias.length ? el('ul', { class: 'lista-ocorrencias' }, ocorrencias.map((o) => el('li', {},
      el('span', { class: 'codigo', text: o.codigo }),
      el('span', { class: 'oco-texto' },
        el('strong', { text: `${etapas[o.etapa] ? etapas[o.etapa].nome : o.etapa}` }), ` — ${o.mensagem}`,
        el('small', { text: `${instanteBR(o.criado_em)}${o.arquivo ? ' · ' + o.arquivo : ''}${o.contexto ? ' · ' + o.contexto : ''}` }),
        o.detalhe ? el('small', { class: 'detalhe', text: o.detalhe }) : null)))) : vazio('Nenhuma falha registrada.'),
    el('details', { class: 'historico' }, el('summary', { text: 'O que significa cada etapa' }),
      el('ul', {}, Object.entries(etapas).map(([cod, e]) => el('li', {}, el('strong', { text: cod }), ` — ${e.processo}: ${e.nome}`)))),
    el('p', { class: 'explica', text: `Leitura dos comprovantes: ${ctx.estado && ctx.estado.leitor ? (ctx.estado.leitor === 'simulado' ? 'SIMULADA (modo de teste — não lê de verdade)' : 'ligada') : 'desligada (falta configurar a chave; os comprovantes entram para preenchimento à mão)'}.` })));
}
