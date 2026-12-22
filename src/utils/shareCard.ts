import type { Dialect } from '../types';

export const SHARE_APP_URL = 'https://shikari-fani.vercel.app';

export const SHARE_POST_TEXT: Record<Dialect, string> = {
  sorani: `زیرەک — شیکاری هەموو بابەتەکانی بیرکاری، فیزیا و کیمیا بە نووسین، وێنە و PDF!
هەر ژمارە، پیت و هەنگاوێک بە ڕیزبەندی و ڕەنگی جیاواز ڕوون دەکرێتەوە، تا تێگەیشتن وەک ئاو خواردنەوە ئاسان بێت.

تاقی بکەرەوە:
${SHARE_APP_URL}`,
  badini: `زیرەک — شیکارا هەمی بابەتێن بیرکاری، فیزیا و کیمیا ب نڤیسین، وێنە و PDF!
هەر ژمارە، پیت و گاڤەک ب ڕێزبەندی و ڕەنگێن جودا دهێتە ڕۆهنکرن، دا تێگەهشتن وەکی ڤەخارنا ئاڤێ ب ساناهی بیت.

تاقی بکە:
${SHARE_APP_URL}`,
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a 1200x675 branded PNG File combining /og-share.jpg with crisp
 * Kurdish text so social shares (Facebook, WhatsApp, Telegram, etc.) show
 * both clean artwork and readable text together.
 */
export async function generateShareImageFile(dialect: Dialect): Promise<File | null> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load share background'));
      el.src = '/og-share.jpg';
    });

    const width = 1200;
    const height = 675;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, width, height);

    // Subtle dark center veil for ultra-crisp text legibility
    const grad = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 420);
    grad.addColorStop(0, 'rgba(6, 20, 16, 0.72)');
    grad.addColorStop(1, 'rgba(6, 20, 16, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Centered glass plaque
    const plaqueW = 540;
    const plaqueH = 290;
    const px = (width - plaqueW) / 2;
    const py = (height - plaqueH) / 2;
    ctx.save();
    drawRoundRect(ctx, px, py, plaqueW, plaqueH, 32);
    ctx.fillStyle = 'rgba(7, 26, 21, 0.74)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    // Brand Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 84px "IBM Plex Sans Arabic", "Vazirmatn", system-ui, sans-serif';
    ctx.fillText('زیرەک', width / 2, py + 92);

    // Tagline
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 28px "Vazirmatn", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(
      dialect === 'badini'
        ? 'شیکارا بیرکاری، فیزیا و کیمیا'
        : 'شیکاری بیرکاری، فیزیا و کیمیا',
      width / 2,
      py + 168,
    );

    // Feature line
    ctx.fillStyle = '#E2ECE8';
    ctx.font = '500 22px "Vazirmatn", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(
      dialect === 'badini'
        ? 'نڤیسین · وێنە · PDF · ڕۆهنکرنا گاڤ ب گاڤ'
        : 'نووسین · وێنە · PDF · ڕوونکردنەوەی هەنگاو بە هەنگاو',
      width / 2,
      py + 216,
    );

    // Domain pill at bottom inside plaque
    ctx.direction = 'ltr';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 20px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('shikari-fani.vercel.app', width / 2, py + 258);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 0.95),
    );
    if (!blob) return null;

    return new File([blob], 'zirak-share.png', { type: 'image/png' });
  } catch {
    return null;
  }
}

export async function shareAppWithCard(
  dialect: Dialect,
  brandTitle: string,
): Promise<'shared' | 'copied' | 'cancelled'> {
  const postText = SHARE_POST_TEXT[dialect];
  const copyFallback = async (): Promise<'copied'> => {
    try {
      await navigator.clipboard.writeText(postText);
    } catch {
      // ignore
    }
    return 'copied';
  };

  try {
    const file = await generateShareImageFile(dialect);
    if (typeof navigator.share === 'function') {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: brandTitle,
          text: postText,
          files: [file],
        });
        return 'shared';
      }
      await navigator.share({
        title: brandTitle,
        text: postText,
        url: SHARE_APP_URL,
      });
      return 'shared';
    }
    return await copyFallback();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return await copyFallback();
  }
}
