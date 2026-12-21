export interface PreparedDocument {
  name: string;
  size: number;
  mimeType: 'application/pdf';
  base64: string;
}

export const MAX_PDF_BYTES = 3 * 1024 * 1024; // 3 MB (Vercel body limit)

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function preparePdfForUpload(
  file: File,
  messages: { wrongType: string; tooLarge: string; readError: string },
): Promise<PreparedDocument> {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    throw new Error(messages.wrongType);
  }
  if (file.size === 0) {
    throw new Error(messages.readError);
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(messages.tooLarge);
  }

  // Verify real PDF magic header (%PDF-) before encoding
  const headerSlice = await file.slice(0, 5).arrayBuffer();
  const headerText = new TextDecoder('ascii').decode(headerSlice);
  if (headerText !== '%PDF-') {
    throw new Error(messages.wrongType);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(messages.readError));
    reader.readAsDataURL(file);
  });

  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : '';
  if (!base64) {
    throw new Error(messages.readError);
  }

  const safeName = file.name.replace(/[\r\n\0]/g, '').trim().slice(0, 120) || 'document.pdf';

  return {
    name: safeName,
    size: file.size,
    mimeType: 'application/pdf',
    base64,
  };
}
