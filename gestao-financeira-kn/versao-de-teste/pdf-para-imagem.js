// VERSÃO DE TESTE — transforma a primeira página (e a segunda, se houver) de um PDF em uma imagem PNG.
// Usa a biblioteca pdf.js, carregada de um endereço público de bibliotecas (o artefato permite esse endereço).
// Se a biblioteca não carregar, quem chamou segue com o PDF: ele entra em amarelo para preencher à mão.

const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let pdfjs = null;

export async function pdfParaImagem(arquivo) {
  if (!pdfjs) {
    const modulo = await import(PDFJS + 'pdf.min.mjs');
    modulo.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
    pdfjs = modulo;
  }
  const documento = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
  const quantas = Math.min(documento.numPages, 2);
  const paginas = [];
  for (let n = 1; n <= quantas; n++) {
    const pagina = await documento.getPage(n);
    const base = pagina.getViewport({ scale: 1 });
    const vista = pagina.getViewport({ scale: Math.min(3, 1300 / base.width) });
    const tela = document.createElement('canvas');
    tela.width = Math.round(vista.width); tela.height = Math.round(vista.height);
    const tinta = tela.getContext('2d');
    tinta.fillStyle = '#fff'; tinta.fillRect(0, 0, tela.width, tela.height);
    await pagina.render({ canvasContext: tinta, viewport: vista }).promise;
    paginas.push(tela);
  }
  const final = document.createElement('canvas');
  final.width = Math.max(...paginas.map((p) => p.width));
  final.height = paginas.reduce((soma, p) => soma + p.height, 0);
  const tinta = final.getContext('2d');
  tinta.fillStyle = '#fff'; tinta.fillRect(0, 0, final.width, final.height);
  let y = 0;
  for (const p of paginas) { tinta.drawImage(p, 0, y); y += p.height; }
  const blob = await new Promise((ok) => final.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('não foi possível gerar a imagem');
  return new File([blob], arquivo.name.replace(/\.pdf$/i, '') + '.png', { type: 'image/png' });
}
