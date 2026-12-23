import { align, canvas, render, type Edit } from "./cleaner";

const longEdge = 2400;
export function encode(c: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((blob) => (blob ? resolve(blob) : reject(Error("저장할 수 없는 이미지예요."))), type, 0.95),
  );
}
export async function decode(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    if (Math.min(bitmap.width, bitmap.height) < 2) throw Error("이미지 크기가 너무 작아요.");
    const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height));
    const c = canvas(bitmap.width * scale, bitmap.height * scale);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    return c;
  } finally {
    bitmap.close();
  }
}

export async function* readPages(file: File) {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf-worker";
    const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
    try {
      const doc = await task.promise;
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: longEdge / Math.max(base.width, base.height) });
        const c = canvas(viewport.width, viewport.height);
        await page.render({ canvas: c, viewport }).promise;
        yield await encode(c, "image/jpeg");
        page.cleanup();
        c.width = 0;
      }
    } finally {
      await task.destroy();
    }
  } else {
    if (!/^image\/(jpeg|png)$/.test(file.type) && !/\.(jpe?g|png)$/i.test(file.name))
      throw Error("지원하지 않는 파일이에요.");
    const c = await decode(file);
    yield await encode(c);
    c.width = 0;
  }
}

export async function exportPdf(pages: { blob: Blob; edit: Edit }[], progress: (n: number) => void) {
  const { PDFDocument, PageSizes } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  for (const [i, page] of pages.entries()) {
    progress(i + 1);
    const raw = await decode(page.blob);
    const original = align(raw, page.edit.corners);
    const result = render(original, page.edit);
    const photo = await pdf.embedJpg(await (await encode(result, "image/jpeg")).arrayBuffer());
    const [w, h] = photo.width > photo.height ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
    const { width, height } = photo.scaleToFit(w, h);
    pdf.addPage([w, h]).drawImage(photo, { x: (w - width) / 2, y: (h - height) / 2, width, height });
    raw.width = original.width = result.width = 0;
  }
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}

export function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export async function example() {
  const c = canvas(1200, 1697),
    ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#192923";
  ctx.font = "bold 50px sans-serif";
  ctx.fillText("수학  ·  단원 확인", 92, 145);
  ctx.font = "27px sans-serif";
  ctx.fillText("이름   ______________", 808, 145);
  ctx.fillRect(92, 194, 1016, 3);
  ctx.fillStyle = "#ffef76";
  ctx.fillRect(92, 242, 412, 51);
  ctx.fillStyle = "#1e2322";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("다음 식을 계산하세요.", 104, 280);
  for (let i = 0; i < 8; i++) {
    const x = 100 + (i % 2) * 525,
      y = 420 + Math.floor(i / 2) * 310;
    ctx.fillStyle = "#1e2322";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(i + 1 + ".     " + (28 + i * 5) + "  +  " + (13 + i * 2) + "  =", x, y);
    ctx.fillStyle = "#bac3c2";
    ctx.fillRect(x, y + 180, 453, 2);
    ctx.fillStyle = i === 5 ? "#b3b3b3" : "#245ac6";
    ctx.font = "italic 55px cursive";
    ctx.fillText(String(41 + i * 7), x + 310, y + 4);
    ctx.strokeStyle = "#e34349";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(x + 344, y - 15, 65, 52, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  return encode(c);
}
