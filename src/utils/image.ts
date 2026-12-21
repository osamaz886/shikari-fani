export interface PreparedImage {
  mimeType: string;
  base64: string;
  previewUrl: string;
}

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.86;

export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('تکایە تەنها پەڕگەی وێنە (JPG یان PNG) هەڵبژێرە.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('قەبارەی وێنەکە زۆر گەورەیە. تکایە وێنەیەکی بچووکتر لە ١٥ مێگابایت هەڵبژێرە.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('خوێندنەوەی وێنەکە سەرکەوتوو نەبوو.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('نەتوانرا وێنەکە بکرێتەوە.'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('کێشەیەک لە ئامادەکردنی وێنەکەدا ڕوویدا.');
  }

  // White matte behind transparent PNGs for crisp math OCR contrast
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = 'image/jpeg';
  const compressedUrl = canvas.toDataURL(outputMime, JPEG_QUALITY);
  const base64 = compressedUrl.split(',')[1] ?? '';

  return {
    mimeType: outputMime,
    base64,
    previewUrl: compressedUrl,
  };
}
