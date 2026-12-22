import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { Check, CheckCircle2, Eraser, FileText, Files, HardDrive, ListChecks, Loader2, TriangleAlert, X } from 'lucide-react';
import { formatFileSize, MAX_PDF_BYTES } from '../utils/pdf';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface PdfPagePickerProps {
  file: File;
  onCancel: () => void;
  onDone: (file: File) => void;
  dialect: 'sorani' | 'badini';
}

const MAX_PAGES = 40;

async function renderPage(doc: any, pageNumber: number, width: number): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width / base.width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
  return canvas;
}

const Thumb: React.FC<{ doc: any; page: number; selected: boolean; onToggle: () => void }> = ({
  doc,
  page,
  selected,
  onToggle,
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);

  // Render a thumbnail only when it scrolls into view, so large books stay fast
  useEffect(() => {
    let alive = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        void renderPage(doc, page, 220)
          .then((c) => alive && setSrc(c.toDataURL('image/jpeg', 0.7)))
          .catch(() => undefined);
      },
      { rootMargin: '300px' },
    );
    if (ref.current) observer.observe(ref.current);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [doc, page]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={`relative rounded-xl border-2 overflow-hidden bg-white aspect-[3/4] cursor-pointer active:scale-95 transition-transform ${
        selected ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/40' : 'border-[#DCE3DF] dark:border-[#24332E]'
      }`}
    >
      {src ? (
        <img src={src} alt="" className="w-full h-full object-contain" />
      ) : (
        <Loader2 className="w-5 h-5 animate-spin text-[#8FA39A] absolute inset-0 m-auto" />
      )}
      <span className="absolute bottom-1 inset-x-0 mx-auto w-fit rounded-full bg-black/65 text-white text-[11px] px-2 tabular-nums">
        {page}
      </span>
      {selected && (
        <span className="absolute top-1 end-1 w-6 h-6 rounded-full bg-[#4F46E5] text-white inline-flex items-center justify-center">
          <Check className="w-4 h-4" />
        </span>
      )}
    </button>
  );
};

export default function PdfPagePicker({ file, onCancel, onDone, dialect }: PdfPagePickerProps) {
  const [doc, setDoc] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [result, setResult] = useState<{ key: string; bytes: Uint8Array } | null>(null);
  const sourceRef = useRef<Promise<PDFDocument | null> | null>(null);
  const imageCache = useRef(new Map<number, { jpg: ArrayBuffer; w: number; h: number }>());
  const key = selected.join(',');

  useEffect(() => {
    let task: any;
    let alive = true;
    void (async () => {
      try {
        const data = new Uint8Array(await file.arrayBuffer());
        task = pdfjs.getDocument({ data, wasmUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/wasm/' });
        const loaded = await task.promise;
        if (!alive) return;
        setDoc(loaded);
        if (loaded.numPages === 1) setSelected([1]);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
      void task?.destroy();
    };
  }, [file]);

  // Build the small PDF from the chosen pages to know its real size
  useEffect(() => {
    if (!doc || selected.length === 0) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        let bytes: Uint8Array | null = null;
        sourceRef.current ??= file
          .arrayBuffer()
          .then((b) => PDFDocument.load(b))
          .catch(() => null);
        const source = await sourceRef.current;
        if (source) {
          try {
            const out = await PDFDocument.create();
            const pages = await out.copyPages(source, selected.map((p) => p - 1));
            pages.forEach((p) => out.addPage(p));
            bytes = await out.save();
          } catch {
            bytes = null;
          }
        }
        // Heavy or locked PDFs: turn the chosen pages into compressed images instead
        if (!bytes || bytes.length > MAX_PDF_BYTES) {
          const out = await PDFDocument.create();
          for (const p of selected) {
            if (cancelled) return;
            let img = imageCache.current.get(p);
            if (!img) {
              const canvas = await renderPage(doc, p, 1200);
              const blob = await new Promise<Blob>((res, rej) =>
                canvas.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.72),
              );
              img = { jpg: await blob.arrayBuffer(), w: canvas.width, h: canvas.height };
              imageCache.current.set(p, img);
            }
            const embedded = await out.embedJpg(img.jpg);
            out.addPage([img.w / 2, img.h / 2]).drawImage(embedded, { x: 0, y: 0, width: img.w / 2, height: img.h / 2 });
          }
          bytes = await out.save();
        }
        if (!cancelled) setResult({ key: selected.join(','), bytes });
      } catch {
        if (!cancelled) setFailed(true);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [doc, file, key]);

  const toggle = (page: number) =>
    setSelected((prev) =>
      prev.includes(page)
        ? prev.filter((p) => p !== page)
        : prev.length >= MAX_PAGES
          ? prev
          : [...prev, page].sort((a, b) => a - b),
    );

  const selectRange = () => {
    if (!doc) return;
    const a = Math.max(1, Math.min(doc.numPages, Number(from) || 1));
    const b = Math.max(a, Math.min(doc.numPages, Number(to) || a, a + MAX_PAGES - 1));
    setSelected(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  };

  const size = result && result.key === key && key ? result.bytes.length : null;
  const tooBig = size !== null && size > MAX_PDF_BYTES;

  const confirm = () => {
    if (!result || size === null || tooBig) return;
    const name = file.name.replace(/\.pdf$/i, '') + ` - ${selected.length}p.pdf`;
    onDone(new File([result.bytes as BlobPart], name, { type: 'application/pdf' }));
  };

  const numberInput =
    'w-16 min-h-[38px] rounded-lg border border-[#DCE3DF] dark:border-[#24332E] bg-transparent text-center text-sm';

  return (
    <div dir="rtl" className="fixed inset-0 z-[60] flex flex-col bg-[#F6F8F7] dark:bg-[#0B110F] text-[#0F1D18] dark:text-[#EFF4F2]">
      <header className="shrink-0 flex items-center justify-between gap-3 px-3 py-2.5 bg-gradient-to-l from-[#4F46E5] to-[#0B8A64] text-white">
        <div className="flex items-center gap-2 min-w-0">
          <Files className="w-6 h-6 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-bold">{dialect === 'badini' ? 'لاپەران هەلبژێرە' : 'لاپەڕەکان هەڵبژێرە'}</div>
            <div className="text-[11px] truncate opacity-90">
              {file.name} · {formatFileSize(file.size)}
              {doc ? ` · ${doc.numPages} لاپەڕە` : ''}
            </div>
          </div>
        </div>
        <button type="button" onClick={onCancel} aria-label="داخستن" className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-xl bg-white/15 cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </header>

      {doc && (
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-3 py-2 border-b border-[#DCE3DF] dark:border-[#24332E]">
          <FileText className="w-4 h-4 text-[#4F46E5]" />
          <span className="text-xs">لە</span>
          <input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} className={numberInput} aria-label="لە لاپەڕە" />
          <span className="text-xs">تا</span>
          <input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} className={numberInput} aria-label="تا لاپەڕە" />
          <button type="button" onClick={selectRange} className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] text-white px-3 text-xs font-bold cursor-pointer">
            <ListChecks className="w-4 h-4" /> دیاری بکە
          </button>
          <button
            type="button"
            onClick={() => setSelected(Array.from({ length: Math.min(doc.numPages, MAX_PAGES) }, (_, i) => i + 1))}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-[#4F46E5] text-[#4F46E5] px-3 text-xs font-bold cursor-pointer"
          >
            <Files className="w-4 h-4" /> {dialect === 'badini' ? 'هەمی' : 'هەموو'}
          </button>
          <button type="button" onClick={() => setSelected([])} className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-[#DCE3DF] dark:border-[#24332E] px-3 text-xs cursor-pointer">
            <Eraser className="w-4 h-4" /> سڕینەوە
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {failed ? (
          <div className="py-16 flex flex-col items-center gap-3 text-sm text-center">
            <TriangleAlert className="w-8 h-8 text-[#D97706]" />
            نەتوانرا ئەم PDF ـە بکرێتەوە. لەوانەیە تێکچووبێت یان وشەی نهێنی هەبێت.
          </div>
        ) : !doc ? (
          <div className="py-16 flex flex-col items-center gap-3 text-sm">
            <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
            لاپەڕەکان دەکرێنەوە...
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
            {Array.from({ length: doc.numPages }, (_, i) => (
              <Thumb key={i} doc={doc} page={i + 1} selected={selected.includes(i + 1)} onToggle={() => toggle(i + 1)} />
            ))}
          </div>
        )}
      </div>

      <footer className="shrink-0 p-3 space-y-2 border-t border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18]">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5">
            <Files className="w-4 h-4" /> {selected.length} لاپەڕە (زۆرترین {MAX_PAGES})
          </span>
          <span className={`inline-flex items-center gap-1.5 font-bold ${tooBig ? 'text-[#B91C1C]' : 'text-[#0B6E52]'}`}>
            <HardDrive className="w-4 h-4" />
            <span dir="ltr">
              {selected.length === 0 ? '0' : size === null ? '...' : formatFileSize(size)} / 3 MB
            </span>
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#E8EEEB] dark:bg-[#15201C] overflow-hidden">
          <div
            className={`h-full transition-all ${tooBig ? 'bg-[#DC2626]' : 'bg-[#0B8A64]'}`}
            style={{ width: `${size === null ? 0 : Math.min(100, (size / MAX_PDF_BYTES) * 100)}%` }}
          />
        </div>
        {tooBig && (
          <p className="flex items-center gap-1.5 text-xs text-[#B91C1C]">
            <TriangleAlert className="w-4 h-4" /> قەبارەکە زۆرە، چەند لاپەڕەیەک لابدە.
          </p>
        )}
        <button
          type="button"
          onClick={confirm}
          disabled={size === null || tooBig}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] text-white font-bold text-sm cursor-pointer disabled:opacity-40"
        >
          {selected.length > 0 && size === null ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
          {dialect === 'badini' ? 'بارکرنا لاپەرێن هەلبژارتی' : 'بارکردنی لاپەڕە هەڵبژێردراوەکان'}
        </button>
      </footer>
    </div>
  );
}
