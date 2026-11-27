import { getCardTierInfo } from "./card-tiers";
import {
  formatPlaytime,
  getGamePlatforms,
  getGamePlaytimeMinutes,
  getGameTrophySummary,
} from "./game-helpers";
import type { GameEntry } from "./types";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadProxiedImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `/api/covers/proxy?url=${encodeURIComponent(url)}`;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ") !== lines.join(" ")) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function slugify(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "jogo"
  );
}

export async function downloadCollectibleCardPng(
  game: GameEntry,
  serialNumber: number,
  playerName?: string
): Promise<void> {
  const width = 750;
  const height = 1050;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas não disponível.");

  const tier = getCardTierInfo(game);
  const trophies = getGameTrophySummary(game);
  const playtime = getGamePlaytimeMinutes(game);
  const platforms = getGamePlatforms(game);

  // Outer dark slab
  drawRoundedRect(ctx, 0, 0, width, height, 42);
  ctx.fillStyle = "#120E1D";
  ctx.fill();

  // Metallic frame
  const frameGrad = ctx.createLinearGradient(0, 0, width, height);
  frameGrad.addColorStop(0, tier.frameStops[0]);
  frameGrad.addColorStop(0.5, tier.frameStops[1]);
  frameGrad.addColorStop(1, tier.frameStops[2]);
  drawRoundedRect(ctx, 18, 18, width - 36, height - 36, 30);
  ctx.fillStyle = frameGrad;
  ctx.fill();

  // Inner artwork window
  const artX = 34;
  const artY = 34;
  const artW = width - 68;
  const artH = height - 68;
  ctx.save();
  drawRoundedRect(ctx, artX, artY, artW, artH, 22);
  ctx.clip();

  const coverImg = game.coverUrl ? await loadProxiedImage(game.coverUrl) : null;
  if (coverImg) {
    drawCoverImage(ctx, coverImg, artX, artY, artW, artH);
  } else {
    const bgGrad = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
    bgGrad.addColorStop(0, "#2E1E59");
    bgGrad.addColorStop(0.5, "#4C1D95");
    bgGrad.addColorStop(1, "#1E182E");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(artX, artY, artW, artH);
  }

  // Top & bottom dark vignettes
  const topFade = ctx.createLinearGradient(0, artY, 0, artY + 180);
  topFade.addColorStop(0, "rgba(12, 8, 22, 0.78)");
  topFade.addColorStop(1, "rgba(12, 8, 22, 0)");
  ctx.fillStyle = topFade;
  ctx.fillRect(artX, artY, artW, 180);

  const bottomFade = ctx.createLinearGradient(0, artY + artH - 420, 0, artY + artH);
  bottomFade.addColorStop(0, "rgba(12, 8, 22, 0)");
  bottomFade.addColorStop(0.4, "rgba(12, 8, 22, 0.72)");
  bottomFade.addColorStop(1, "rgba(12, 8, 22, 0.96)");
  ctx.fillStyle = bottomFade;
  ctx.fillRect(artX, artY + artH - 420, artW, 420);

  // Subtle holographic sheen for rare+ tiers
  if (tier.isHolo) {
    const holo = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
    holo.addColorStop(0, "rgba(255,255,255,0)");
    holo.addColorStop(0.35, "rgba(167, 139, 250, 0.14)");
    holo.addColorStop(0.5, "rgba(255, 255, 255, 0.2)");
    holo.addColorStop(0.65, "rgba(34, 211, 238, 0.12)");
    holo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = holo;
    ctx.fillRect(artX, artY, artW, artH);
  }

  // Top header pills
  const leftLabel = trophies ? `${trophies.progress}%` : game.completed ? "100%" : "PSN";
  drawRoundedRect(ctx, 54, 52, 112, 42, 21);
  ctx.fillStyle = "rgba(18, 14, 29, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(leftLabel, 110, 73);

  // Center stage badge
  const stageGrad = ctx.createLinearGradient(255, 52, 495, 52);
  stageGrad.addColorStop(0, tier.pillStops[0]);
  stageGrad.addColorStop(1, tier.pillStops[1]);
  drawRoundedRect(ctx, 255, 52, 240, 40, 20);
  ctx.fillStyle = stageGrad;
  ctx.fill();
  ctx.fillStyle = tier.pillTextHex;
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText(tier.stageLabel, 375, 72);

  // Right platform pill
  const platText = platforms[0] ?? "PS5";
  drawRoundedRect(ctx, width - 166, 52, 112, 42, 21);
  ctx.fillStyle = "rgba(18, 14, 29, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 20px system-ui, sans-serif";
  ctx.fillText(platText, width - 110, 73);

  // Lower translucent stats panel
  const panelX = 54;
  const panelY = 708;
  const panelW = width - 108;
  const panelH = 228;
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 22);
  ctx.fillStyle = "rgba(15, 11, 26, 0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(196, 181, 253, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title inside panel
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 30px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const titleLines = wrapTextLines(ctx, game.title, panelW - 48, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, panelX + 24, panelY + 22 + idx * 36);
  });

  // Divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(panelX + 24, panelY + 114);
  ctx.lineTo(panelX + panelW - 24, panelY + 114);
  ctx.stroke();

  // 3 metrics row
  const metric1Val = playtime > 0 ? formatPlaytime(playtime).toUpperCase() : "—";
  const metric2Val = trophies
    ? `${trophies.earnedTotal}/${trophies.definedTotal}`
    : game.completed
    ? "ZERADO"
    : "PENDENTE";
  const metric3Val = game.rating
    ? `${"★".repeat(game.rating)}`
    : trophies
    ? `${trophies.progress}%`
    : "—";
  const metric3Label = game.rating ? "NOTA" : "TROFÉUS";

  const cols = [
    { val: metric1Val, label: "TEMPO" },
    { val: metric2Val, label: "TROFÉUS" },
    { val: metric3Val, label: metric3Label },
  ];
  const colW = (panelW - 48) / 3;

  cols.forEach((col, i) => {
    const cx = panelX + 24 + colW * i + colW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillText(col.val, cx, panelY + 132);

    ctx.fillStyle = "#C4B5FD";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText(col.label, cx, panelY + 172);

    if (i > 0) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.beginPath();
      ctx.moveTo(panelX + 24 + colW * i, panelY + 130);
      ctx.lineTo(panelX + 24 + colW * i, panelY + 194);
      ctx.stroke();
    }
  });

  // Footer metadata line
  ctx.textAlign = "left";
  ctx.fillStyle = "#DDD6FE";
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillText(playerName || "ESTANTE PLAYSTATION", 58, 962);

  ctx.textAlign = "right";
  const serialStr = `#${String(serialNumber).padStart(4, "0")}`;
  const rightMeta = tier.stars ? `${tier.stars}  |  ${serialStr}` : serialStr;
  ctx.fillStyle = "#E9D5FF";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(rightMeta, width - 58, 962);

  ctx.restore();

  // Bottom rarity pill overlapping frame
  const pillW = 240;
  const pillH = 40;
  const pillX = (width - pillW) / 2;
  const pillY = height - 48;
  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
  pillGrad.addColorStop(0, tier.pillStops[0]);
  pillGrad.addColorStop(1, tier.pillStops[1]);
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 20);
  ctx.fillStyle = pillGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = tier.pillTextHex;
  ctx.font = "900 18px system-ui, sans-serif";
  ctx.fillText(tier.label, width / 2, pillY + pillH / 2);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("Falha ao gerar imagem PNG.");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(game.title)}-card.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
