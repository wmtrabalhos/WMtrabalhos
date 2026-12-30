// FERRAMENTA — monta a versão de teste (a que abre direto no Claude, sem hospedagem).
// Junta as telas (public/), as etapas (src/) e os três arquivos próprios da versão de teste
// (versao-de-teste/) na pasta versao-de-teste/saida/, que é o que se publica.
//   npm run teste:montar

import { cp, mkdir, rm, readFile, writeFile, readdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = join(raiz, 'versao-de-teste', 'saida');

// O que só existe na hospedagem e não entra na página
const FORA = ['worker.js', 'gaveta-d1.js', 'a3-leitor-claude.js', 'a3-leitor-simulado.js'];

await rm(saida, { recursive: true, force: true });
await mkdir(join(saida, 'teste'), { recursive: true });

await cp(join(raiz, 'public', 'estilo.css'), join(saida, 'estilo.css'));
await cp(join(raiz, 'public', 'icone.svg'), join(saida, 'icone.svg'));
await cp(join(raiz, 'public', 'js'), join(saida, 'js'), { recursive: true });
await cp(join(raiz, 'src'), join(saida, 'src'), { recursive: true, filter: (origem) => !FORA.some((f) => origem.endsWith('/' + f)) });
await cp(join(raiz, 'versao-de-teste', 'index.html'), join(saida, 'index.html'));
for (const f of ['iniciar.js', 'gaveta-espelhada.js', 'leitor-pagina.js', 'pdf-para-imagem.js']) {
  await cp(join(raiz, 'versao-de-teste', f), join(saida, 'teste', f));
}

// Conferência: todo "import" de dentro da página precisa apontar para um arquivo que foi junto.
const arquivos = (await readdir(saida, { recursive: true })).filter((a) => a.endsWith('.js'));
const problemas = [];
for (const a of arquivos) {
  const texto = await readFile(join(saida, a), 'utf8');
  for (const m of texto.matchAll(/(?:from\s+|import\s*\(\s*)'([^']+)'/g)) {
    const alvo = m[1];
    if (!alvo.startsWith('.')) { problemas.push(`${a}: importa "${alvo}", que não existe na página`); continue; }
    try { await access(resolve(dirname(join(saida, a)), alvo)); } catch (_) { problemas.push(`${a}: não achei ${alvo}`); }
  }
}
if (problemas.length) { console.error(problemas.join('\n')); process.exit(1); }

const lista = (await readdir(saida, { recursive: true, withFileTypes: true })).filter((e) => e.isFile())
  .map((e) => join(e.parentPath || e.path, e.name).slice(saida.length + 1)).sort();
await writeFile(join(saida, 'arquivos.json'), JSON.stringify(lista.filter((a) => a !== 'arquivos.json'), null, 2));
console.log(`Versão de teste montada em versao-de-teste/saida/ (${lista.length} arquivos).`);
