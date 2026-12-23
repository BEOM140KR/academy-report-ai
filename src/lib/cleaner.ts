export type Point = [number, number];
export type Stroke = { mode: "erase" | "restore" | "rect"; points: Point[]; size: number };
export const defaults = {
  red: true,
  blue: true,
  green: false,
  marker: true,
  custom: null as number[] | null,
  sensitivity: 50,
  pencil: 0,
  lighting: false,
  white: 0,
  sharp: 0,
  mono: false,
};
export type Settings = typeof defaults;
export type Edit = { settings: Settings; strokes: Stroke[]; corners?: Point[] };
export const bounds: Point[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function validQuad(p: Point[]) {
  return p.every(([x, y], i) => {
    const [a, b] = p[(i + 1) % 4],
      [c, d] = p[(i + 2) % 4];
    return (a - x) * (d - y) - (b - y) * (c - x) > 0.015;
  });
}

// Inverse map the unit square to the four paper corners; sample bilinearly.
export function align(source: HTMLCanvasElement, corners?: Point[]) {
  if (!corners) return source;
  const { width: w, height: h } = source;
  const p = corners.map(([x, y]) => [x * (w - 1), y * (h - 1)]);
  const [[a, b], [c, d], [e, f], [g, h0]] = p;
  const dx = c - e,
    dy = d - f,
    ux = g - e,
    uy = h0 - f;
  const sx = a - c + e - g,
    sy = b - d + f - h0;
  const det = dx * uy - ux * dy;
  const k = (sx * uy - sy * ux) / det,
    l = (dx * sy - dy * sx) / det;
  const landscape = Math.hypot(c - a, d - b) > Math.hypot(g - a, h0 - b);
  const side = Math.max(w, h);
  const out = canvas(landscape ? side : side / Math.SQRT2, landscape ? side / Math.SQRT2 : side);
  const ctx = out.getContext("2d")!;
  const src = source.getContext("2d")!.getImageData(0, 0, w, h).data;
  const img = ctx.createImageData(out.width, out.height);
  for (let j = 0; j < out.height; j++) {
    const v = j / (out.height - 1);
    for (let i = 0; i < out.width; i++) {
      const u = i / (out.width - 1),
        z = 1 + k * u + l * v;
      const x = Math.max(0, Math.min(w - 1, (a + (c - a + k * c) * u + (g - a + l * g) * v) / z));
      const y = Math.max(0, Math.min(h - 1, (b + (d - b + k * d) * u + (h0 - b + l * h0) * v) / z));
      const ix = Math.min(w - 2, Math.floor(x)),
        iy = Math.min(h - 2, Math.floor(y));
      const tx = x - ix,
        ty = y - iy,
        start = (iy * w + ix) * 4,
        target = (j * out.width + i) * 4;
      for (let t = 0; t < 3; t++) {
        const m = start + t,
          n = m + w * 4;
        img.data[target + t] =
          (1 - ty) * ((1 - tx) * src[m] + tx * src[m + 4]) + ty * ((1 - tx) * src[n] + tx * src[n + 4]);
      }
      img.data[target + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

export function processPaper(original: HTMLCanvasElement, s: Settings) {
  const { width: w, height: h } = original;
  const out = canvas(w, h),
    ctx = out.getContext("2d")!;
  const img = original.getContext("2d")!.getImageData(0, 0, w, h);
  const pixels = img.data;
  // A blurred miniature estimates local paper brightness without the cost of a full-size blur.
  let light: Uint8ClampedArray | undefined;
  if (s.lighting) {
    const small = canvas(32, 32);
    small.getContext("2d")!.drawImage(original, 0, 0, 32, 32);
    ctx.drawImage(small, 0, 0, w, h);
    light = ctx.getImageData(0, 0, w, h).data;
  }
  const cutoff = 84 - s.sensitivity * 0.78;
  const custom = s.custom;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    const high = Math.max(r, g, b),
      low = Math.min(r, g, b);
    const match =
      high - low > cutoff &&
      ((s.red && r - Math.max(g, b) > cutoff * 0.45) ||
        (s.blue && b - r > cutoff * 0.75 && b >= g) ||
        (s.green && g - Math.max(r, b) > cutoff * 0.38) ||
        (s.marker &&
          high > 170 &&
          (Math.min(r, g) - b > cutoff ||
            (g - r > cutoff && g >= b) ||
            Math.min(r, b) - g > cutoff ||
            Math.min(g, b) - r > cutoff)));
    const picked =
      custom &&
      Math.max(Math.abs(r - custom[0]), Math.abs(g - custom[1]), Math.abs(b - custom[2])) <
        10 + s.sensitivity * 0.76;
    if ((match && high > 68) || picked) {
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
      continue;
    }
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const factor = light ? Math.max(1, 245 / Math.max(128, light[i + 1])) : 1;
    const fade = (s.pencil / 100) * Math.max(0, Math.min(1, (gray - 76) / 82));
    const white = (s.white / 100) * Math.max(0, Math.min(1, (gray - 150) / 70));
    for (let t = i; t < i + 3; t++) {
      const value = (s.mono ? gray : pixels[t]) * factor;
      pixels[t] = 255 - (255 - value) * (1 - fade) * (1 - white);
    }
  }
  if (s.sharp) {
    const copy = pixels.slice(),
      strength = s.sharp / 200;
    for (let i = 4 * w + 4; i < pixels.length - 4 * w - 4; i += 4) {
      if (i % (w * 4) === 0 || i % (w * 4) === 4 * w - 4) continue;
      for (let j = i; j < i + 3; j++)
        pixels[j] += strength * (4 * copy[j] - copy[j - 4] - copy[j + 4] - copy[j - 4 * w] - copy[j + 4 * w]);
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

export function paint(ctx: CanvasRenderingContext2D, original: HTMLCanvasElement, stroke: Stroke) {
  const { width: w, height: h } = original;
  const [a, b] = stroke.points[0];
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle =
    stroke.mode === "restore" ? ctx.createPattern(original, "no-repeat")! : "#fff";
  if (stroke.mode === "rect") {
    const [x, y] = stroke.points[stroke.points.length - 1];
    ctx.fillRect(a * w, b * h, (x - a) * w, (y - b) * h);
  } else {
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = stroke.size * w;
    ctx.beginPath();
    ctx.moveTo(a * w, b * h);
    ctx.lineTo(a * w + 0.01, b * h);
    for (const [x, y] of stroke.points) ctx.lineTo(x * w, y * h);
    ctx.stroke();
  }
  ctx.restore();
}

export function render(original: HTMLCanvasElement, edit: Edit) {
  const out = processPaper(original, edit.settings);
  for (const stroke of edit.strokes) paint(out.getContext("2d")!, original, stroke);
  return out;
}
