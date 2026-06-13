/**
 * Extracts the dominant color from an image URL using Canvas pixel sampling.
 * Downscales the image to a tiny resolution to make sampling fast.
 */
export function extractDominantColor(imageUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const size = 40; // Sample at 40x40 for speed
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve("#888888"); return; }

        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        // Bucket colors by rounding to nearest 32 to group similar colors
        const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue; // Skip transparent pixels

          // Skip very dark or very light (near-white/near-black) pixels
          const brightness = (r + g + b) / 3;
          if (brightness < 30 || brightness > 230) continue;

          // Skip very desaturated (gray) pixels
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;
          if (saturation < 0.15) continue;

          const step = 32;
          const kr = Math.round(r / step) * step;
          const kg = Math.round(g / step) * step;
          const kb = Math.round(b / step) * step;
          const key = `${kr},${kg},${kb}`;

          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count++;
          } else {
            buckets.set(key, { r, g, b, count: 1 });
          }
        }

        if (buckets.size === 0) {
          resolve("#888888");
          return;
        }

        // Find the most frequent color bucket
        let best = { r: 128, g: 128, b: 128, count: 0 };
        for (const bucket of buckets.values()) {
          if (bucket.count > best.count) {
            best = bucket;
          }
        }

        // Average the accumulated colors in the winning bucket
        const avgR = Math.round(best.r / best.count);
        const avgG = Math.round(best.g / best.count);
        const avgB = Math.round(best.b / best.count);

        // Lighten the color slightly to make it a pleasant border color
        const lighten = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.3));
        const fr = lighten(avgR);
        const fg = lighten(avgG);
        const fb = lighten(avgB);

        const hex = `#${fr.toString(16).padStart(2, "0")}${fg.toString(16).padStart(2, "0")}${fb.toString(16).padStart(2, "0")}`;
        resolve(hex);
      } catch {
        resolve("#888888");
      }
    };
    img.onerror = () => resolve("#888888");
    img.src = imageUrl;
  });
}
