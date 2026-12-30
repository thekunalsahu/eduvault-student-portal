function drawRoundedRect(ctx, x, y, w, h, r) {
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

export function createCardFrontTexture() {
  const w = 1024;
  const h = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep obsidian background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0a0a0c');
  bg.addColorStop(0.55, '#131317');
  bg.addColorStop(1, '#060608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 2;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 64; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle diagonal white sheen arc
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.14, 20, w * 0.85, h * 0.14, 520);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Inner crisp hairline border
  drawRoundedRect(ctx, 46, 46, w - 92, h - 92, 42);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand top row
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(136, 205, 42, 0, Math.PI * 2);
  ctx.fill();

  // Graduation cap emblem inside circle
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(136, 182);
  ctx.lineTo(164, 198);
  ctx.lineTo(136, 213);
  ctx.lineTo(108, 198);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(122, 209, 28, 12);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px Inter, Segoe UI, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('EduVault', 198, 206);

  // Top-right badge
  drawRoundedRect(ctx, 700, 174, 228, 62, 31);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STUDENT ID', 814, 206);
  ctx.textAlign = 'left';

  // Center portrait silhouette card
  drawRoundedRect(ctx, 292, 320, 440, 440, 48);
  ctx.fillStyle = '#18181d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Stylized monochrome student avatar
  ctx.save();
  drawRoundedRect(ctx, 292, 320, 440, 440, 48);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(512, 488, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(512, 745, 168, 138, 0, Math.PI, 0, false);
  ctx.fill();
  ctx.restore();

  // Name & Meta
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '600 26px Inter, Segoe UI, sans-serif';
  ctx.fillText('VERIFIED STUDENT ACCESS', w / 2, 838);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px Inter, Segoe UI, sans-serif';
  ctx.fillText('YOUR PROFILE', w / 2, 916);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '500 32px monospace';
  ctx.fillText('STU-2026-001', w / 2, 982);

  // Divider line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 1052);
  ctx.lineTo(w - 120, 1052);
  ctx.stroke();

  // Info strip
  ctx.textAlign = 'left';
  ctx.fillStyle = '#71717a';
  ctx.font = '600 22px Inter, Segoe UI, sans-serif';
  ctx.fillText('ACCESS LEVEL', 124, 1106);
  ctx.fillText('DATABASE', w - 340, 1106);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px Inter, Segoe UI, sans-serif';
  ctx.fillText('Owner Only', 124, 1152);
  ctx.fillText('SQLite • REST', w - 340, 1152);

  // Barcode footer
  const barX = 124;
  const barY = 1222;
  const barH = 110;
  const pattern = [6, 3, 2, 4, 8, 2, 5, 3, 2, 6, 4, 2, 9, 3, 3, 5, 2, 7, 4, 2, 5, 6, 2, 3, 8, 2, 4, 6, 2, 5, 3, 7, 2, 4, 6, 3, 2, 8];
  let cx = barX;
  ctx.fillStyle = '#ffffff';
  pattern.forEach((bw, idx) => {
    const px = bw * 3.1;
    if (idx % 2 === 0 && cx + px < w - 124) {
      ctx.fillRect(cx, barY, px, barH);
    }
    cx += px + 4;
  });

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DRAG • THROW • CLICK TO FLIP', w / 2, 1368);

  return canvas.toDataURL('image/png');
}

export function createCardBackTexture() {
  const w = 1024;
  const h = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Crisp pure white back
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Solid black top header strip
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, 280);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 50px Inter, Segoe UI, sans-serif';
  ctx.fillText('EDUVAULT PASS', w / 2, 198);

  // Border frame
  drawRoundedRect(ctx, 48, 48, w - 96, h - 96, 42);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // QR Code card container
  const qrSize = 420;
  const qrX = (w - qrSize) / 2;
  const qrY = 380;
  drawRoundedRect(ctx, qrX - 36, qrY - 36, qrSize + 72, qrSize + 72, 36);
  ctx.fillStyle = '#f4f4f5';
  ctx.fill();
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Deterministic sharp QR matrix
  const cells = 15;
  const cellSize = qrSize / cells;
  ctx.fillStyle = '#09090b';
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inCorner =
        (r < 4 && c < 4) ||
        (r < 4 && c >= cells - 4) ||
        (r >= cells - 4 && c < 4);
      const cornerBorder =
        (inCorner && (r === 0 || r === 3 || r === cells - 4 || r === cells - 1 || c === 0 || c === 3 || c === cells - 4 || c === cells - 1)) ||
        (r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 1) || (r === 2 && c === 2) ||
        (r === 1 && c === cells - 3) || (r === 1 && c === cells - 2) || (r === 2 && c === cells - 3) || (r === 2 && c === cells - 2) ||
        (r === cells - 3 && c === 1) || (r === cells - 3 && c === 2) || (r === cells - 2 && c === 1) || (r === cells - 2 && c === 2);
      const hash = ((r * 31 + c * 17 + r * c * 7) % 11) < 5;
      if (cornerBorder || (!inCorner && hash)) {
        ctx.fillRect(qrX + c * cellSize + 2, qrY + r * cellSize + 2, cellSize - 4, cellSize - 4);
      }
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#09090b';
  ctx.font = '800 40px Inter, Segoe UI, sans-serif';
  ctx.fillText('PRIVATE & ENCRYPTED', w / 2, 922);

  ctx.fillStyle = '#52525b';
  ctx.font = '500 30px Inter, Segoe UI, sans-serif';
  ctx.fillText('Log in with your email and password', w / 2, 988);
  ctx.fillText('to verify your identity, view your saved', w / 2, 1034);
  ctx.fillText('details, and edit your own profile.', w / 2, 1080);

  // Signature strip
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 1220);
  ctx.lineTo(w - 220, 1220);
  ctx.stroke();

  ctx.fillStyle = '#71717a';
  ctx.font = '600 24px monospace';
  ctx.fillText('AUTHORIZED SIGNATURE', w / 2, 1264);

  ctx.fillStyle = '#09090b';
  ctx.font = '700 24px Inter, Segoe UI, sans-serif';
  ctx.fillText('EDUVAULT • STUDENT PORTAL 2026', w / 2, 1344);

  return canvas.toDataURL('image/png');
}

export function createStrapBandTexture() {
  const w = 1024;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c0c0f';
  ctx.fillRect(0, 0, w, h);

  // Crisp subtle edge stitching
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let x = 0; x < w; x += 26) {
    ctx.fillRect(x, 12, 14, 4);
    ctx.fillRect(x, h - 16, 14, 4);
  }

  // Repeating crisp white text
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px Inter, Segoe UI, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('EDUVAULT   •   STUDENT ID   •   ', w / 2, h / 2 + 2);

  return canvas.toDataURL('image/png');
}
