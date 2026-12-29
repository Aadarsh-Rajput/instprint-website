// Client-side PDF scan with pdf.js: count pages and detect which pages use
// colour, by rendering each page to a small canvas and sampling pixels.
// A page counts as colour when enough sampled pixels have clearly different
// red/green/blue values (grey/black/white pixels have R ≈ G ≈ B).
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export async function scanPdf(file) {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const colourPageNumbers = [];

  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
    const page = await pdf.getPage(pageNo);
    const viewport = page.getViewport({ scale: 0.35 }); // small = fast
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const { data: pixels } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let colourPixels = 0;
    let sampled = 0;
    for (let i = 0; i < pixels.length; i += 16) { // sample every 4th pixel
      const r = pixels[i]; const g = pixels[i + 1]; const b = pixels[i + 2];
      sampled += 1;
      // Black/grey text has R ≈ G ≈ B (spread near 0), so it never counts.
      // A clear spread means real colour ink (e.g. a red block: 255,0,0).
      if (Math.max(r, g, b) - Math.min(r, g, b) > 40) colourPixels += 1;
    }
    if (sampled && colourPixels / sampled > 0.002) colourPageNumbers.push(pageNo);
  }

  const pages = pdf.numPages;
  try { await pdf.destroy(); } catch { /* ignore cleanup errors */ }
  return { pages, colourPageNumbers };
}
