/**
 * Render a journal entry as a beautiful, shareable image:
 * the album art and the person's words as one object, with a quiet footer.
 * Pure canvas — no dependencies.
 */
import { extractAccent } from "./palette";

const W = 1080;
const H = 1350;

export async function downloadShareCard(entry) {
  const music = entry.song || entry.album;
  const coverUrl = entry.song?.album?.cover_art_url || entry.album?.cover_art_url;
  const accent = await extractAccent(coverUrl);

  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Background — deep room lit faintly by the record's color.
  ctx.fillStyle = "#0e0d0b";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 340, 60, W / 2, 340, 900);
  glow.addColorStop(0, withAlpha(accent, 0.28));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Album art, centered, rounded, with soft shadow.
  const artSize = 520;
  const artX = (W - artSize) / 2;
  const artY = 130;
  try {
    const img = await loadImage(coverUrl);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    roundRect(ctx, artX, artY, artSize, artSize, 28);
    ctx.clip();
    ctx.drawImage(img, artX, artY, artSize, artSize);
    ctx.restore();
  } catch {
    // No art available — the words carry the card.
  }

  // Title and artist.
  ctx.textAlign = "center";
  ctx.fillStyle = "#efe9df";
  ctx.font = "italic 46px Fraunces, Georgia, serif";
  ctx.fillText(truncate(ctx, music?.name || "", W - 160), W / 2, artY + artSize + 90);
  ctx.fillStyle = "rgba(239,233,223,0.55)";
  ctx.font = "30px Inter, sans-serif";
  ctx.fillText(truncate(ctx, music?.artist || "", W - 200), W / 2, artY + artSize + 140);

  // The words.
  ctx.fillStyle = "#efe9df";
  ctx.font = "300 38px Fraunces, Georgia, serif";
  const words = entry.content || "a voice note lives here";
  const excerpt = words.length > 420 ? `${words.slice(0, 420).trimEnd()}…` : words;
  wrapText(ctx, `“${excerpt}”`, W / 2, artY + artSize + 230, W - 220, 58, 7);

  // The date — a Polaroid gets a caption.
  if (entry.created_at) {
    ctx.fillStyle = "rgba(239,233,223,0.45)";
    ctx.font = "24px Inter, sans-serif";
    const date = new Date(entry.created_at).toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    ctx.fillText(date, W / 2, H - 130);
  }

  // Quiet footer.
  ctx.fillStyle = "rgba(239,233,223,0.35)";
  ctx.font = "italic 26px Fraunces, Georgia, serif";
  ctx.fillText("impresso", W / 2, H - 70);

  const link = document.createElement("a");
  link.download = `impresso-${(music?.name || "entry").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    if (!url) return reject(new Error("no image"));
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (lines === maxLines - 1) {
        ctx.fillText(truncate(ctx, `${line}…`, maxWidth), x, y + lines * lineHeight);
        return;
      }
      ctx.fillText(line, x, y + lines * lineHeight);
      line = words[i];
      lines += 1;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + lines * lineHeight);
}

function withAlpha(rgb, alpha) {
  return rgb.startsWith("rgb(")
    ? rgb.replace("rgb(", "rgba(").replace(")", `, ${alpha})`)
    : rgb;
}
