// PAINEL — PROCESSO D (ACESSO): ajustes do escritório, WhatsApp, segurança e ocorrências (erros).
import { api } from './api.js';
import { ctx } from './contexto.js';
import { el, icone, instanteBR, avisar, perguntar, campo, botao, vazio, juntar } from './ui.js';

export async function telaAjustes(area) {
  const [aj, etapas, ocorrencias, entradas] = await Promise.all([
    api('GET', '/api/ajustes'), api('GET', '/api/etapas'), api('GET', '/api/ocorrencias'), api('GET', '/api/entradas')]);
  const semSenha = ctx.estado && ctx.estado.sem_senha;

  juntar(area, el('div', { class: 'cabeca-tela' }, el('h1', { text: 'Ajustes' })));

  // ----- Escritório e contas favorecidas
  const nome = el('input', { class: 'campo', type: 'text', maxlength: '80', value: aj.nome_escritorio });
  const alerta = el('input', { class: 'campo', type: 'number', min: '1', max: '3650', value: aj.alerta_dias });
  let favorecidos = aj.favorecidos.map((f) => ({ ...f }));
  const listaFav = el('div', { class: 'lista-editavel' });
  function desenharFav() {
    listaFav.replaceChildren(...favorecidos.map((f, i) => el('div', { class: 'linha-editavel' },
      el('input', { class: 'campo', type: 'text', placeholder: 'Apelido (ex.: conta do escritório)', maxlength: '40', value: f.apelido || '', oninput: (e) => { f.apelido = e.target.value; } }),
      el('input', { class: 'campo', type: 'text', placeholder: 'Nome como aparece no comprovante', maxlength: '120', value: f.nome || '', oninput: (e) => { f.nome = e.target.value; } }),
      el('input', { class: 'campo', type: 'text', placeholder: 'CPF ou CNPJ', maxlength: '20', value: f.documento || '', oninput: (e) => { f.documento = e.target.value; } }),
      el('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Remover conta', onclick: () => { favorecidos.splice(i, 1); desenharFav(); } }, icone('lixo')))));
    if (!favorecidos.length) juntar(listaFav, vazio('Nenhuma conta cadastrada. Sem isso, a ferramenta não consegue avisar quando um pagamento foi para outra conta.'));
  }
  desenharFav();
  juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'Escritório' }),
    campo('Nome que aparece no topo', nome),
    campo('Avisar quando um cliente ficar sem pagar por (dias)', alerta, 'Vale para todos; cada cliente pode ter um prazo próprio na ficha.'),
    el('h3', { text: 'Contas que recebem os pagamentos' }),
    el('p', { class: 'explica', text: 'A ferramenta compara o favorecido de cada comprovante com estas contas. Se o dinheiro foi para outra, aparece um aviso grave. O CPF é guardado só em parte.' }),
    listaFav,
    el('div', { class: 'linha-botoes' },
      el('button', { class: 'botao', type: 'button', onclick: () => { favorecidos.push({ apelido: '', nome: '', documento: '' }); desenharFav(); } }, icone('mais'), 'Adicionar conta'),
      botao('Salvar', async () => {
        const r = await api('PUT', '/api/ajustes', { nome_escritorio: nome.value, alerta_dias: Number(alerta.value), favorecidos });
        favorecidos = r.favorecidos.map((f) => ({ ...f }));
        desenharFav();
        avisar('Ajustes salvos.', 'ok');
        document.querySelectorAll('[data-nome-escritorio]').forEach((n) => { n.textContent = r.nome_escritorio; });
      }, 'botao-primario'))));

  // ----- WhatsApp
  const remetentes = el('textarea', { class: 'campo', rows: '3', placeholder: 'Um número por linha, com DDD. Ex.: 11 98765-4321' });
  remetentes.value = aj.whatsapp.remetentes.join('\n');
  const dona = el('input', { class: 'campo', type: 'tel', maxlength: '20', placeholder: 'Ex.: 11 91234-5678', value: aj.whatsapp.numero_dona });
  juntar(area, el('section', { class: 'bloco' },
    el('h2', { text: 'WhatsApp' }),
    el('p', { class: 'explica', text: 'A entrada pelo WhatsApp só funciona depois que o número for ligado à API oficial da Meta (passo a passo em docs/PUBLICACAO.md). Enquanto isso, envie os comprovantes pelo botão "Enviar comprovante".' }),
    campo('Quem pode mandar comprovantes para o número da ferramenta', remetentes, 'Mensagens de qualquer outro número são ignoradas e não são lidas.'),
    campo('Número da dona (modo coexistência)', dona, 'O que o escritório enviar pelo aplicativo para este número vira lançamento. Deixe vazio se não usar.'),
    el('div', { class: 'linha-botoes' }, botao('Salvar WhatsApp', async () => {
      await api('PUT', '/api/ajustes', { whatsapp: { remetentes: remetentes.value.split(/[\n,;]+/).map((x) => (x.replace(/\D/g, '').length <= 11 ? '55' : '') + x.replace(/\D/g, '')).filter((x) => x.length > 2), numero_dona: dona.value ? (dona.value.replace(/\D/g, '').length <= 11 ? '55' : '') + dona.value.replace(/\D/g, '') : '' } });
      avisar('WhatsApp salvo.', 'ok');
      ctx.atualizar();
    }, 'botao-primario')),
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
