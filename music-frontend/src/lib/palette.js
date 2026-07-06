/**
 * Extract a gentle accent color from album art, so every entry is lit
 * by the record it's about. Fails quietly to the default accent.
 */
const FALLBACK = "#c8b08a";
const cache = new Map();

export async function extractAccent(imageUrl) {
  if (!imageUrl) return FALLBACK;
  if (cache.has(imageUrl)) return cache.get(imageUrl);

  try {
    const img = await loadImage(imageUrl);
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    // Pick the most saturated, reasonably bright pixel cluster.
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lightness = (max + min) / 510;
      const saturation = max === 0 ? 0 : (max - min) / max;
      const score = saturation * (1 - Math.abs(lightness - 0.55));
      if (score > bestScore) {
        bestScore = score;
        best = [r, g, b];
      }
    }
    if (!best) return FALLBACK;

    const accent = soften(best);
    cache.set(imageUrl, accent);
    return accent;
  } catch {
    return FALLBACK; // CORS or network issue — the room stays candlelit
  }
}

/** Lift very dark colors and mute very loud ones so text stays readable. */
function soften([r, g, b]) {
  const lift = (c) => Math.round(Math.min(235, Math.max(70, c * 0.85 + 45)));
  return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/** Apply an accent to the page's CSS variables. */
export function applyAccent(accent) {
  document.documentElement.style.setProperty("--accent", accent || FALLBACK);
}

export function resetAccent() {
  document.documentElement.style.removeProperty("--accent");
}
