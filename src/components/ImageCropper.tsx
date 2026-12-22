import React, { useEffect, useRef, useState } from 'react';

interface Box { x: number; y: number; w: number; h: number }

interface Props {
  file: File;
  onDone: (file: File) => void;
  onCancel: () => void;
}

/** Lets the student frame just the question before it is sent. */
export function ImageCropper({ file, onDone, onCancel }: Props) {
  const [url, setUrl] = useState('');
  const [box, setBox] = useState<Box | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    setBox(null);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  // Position as a fraction (0..1) of the shown picture
  const point = (e: React.PointerEvent) => {
    const r = imgRef.current!.getBoundingClientRect();
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = point(e);
    setBox(null);
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const p = point(e);
    setBox({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  const up = () => { start.current = null; };

  const usable = box !== null && box.w > 0.04 && box.h > 0.02;

  const crop = () => {
    const img = imgRef.current;
    if (!img || !box) return;
    const sx = box.x * img.naturalWidth;
    const sy = box.y * img.naturalHeight;
    const sw = box.w * img.naturalWidth;
    const sh = box.h * img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    const ctx = canvas.getContext('2d');
    if (!ctx) return onDone(file);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => onDone(blob ? new File([blob], 'question.jpg', { type: 'image/jpeg' }) : file),
      'image/jpeg',
      0.92,
    );
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-[80] flex flex-col bg-black text-white p-3 gap-3">
      <p className="text-center text-sm font-semibold">بە پەنجەت چوارگۆشەیەک لەسەر پرسیارەکە بکێشە</p>
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div
          dir="ltr"
          className="relative inline-block touch-none select-none overflow-hidden"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {url && (
            <img ref={imgRef} src={url} alt="" draggable={false} className="block max-w-full max-h-[calc(100dvh-170px)]" />
          )}
          {box && (
            <div
              className="absolute border-2 border-[#34D399] shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] pointer-events-none"
              style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
            />
          )}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-sm font-bold">
        <button type="button" onClick={onCancel} className="rounded-xl bg-white/15 py-3">پاشگەزبوونەوە</button>
        <button type="button" onClick={() => onDone(file)} className="rounded-xl bg-white/15 py-3">هەموو وێنەکە</button>
        <button type="button" onClick={crop} disabled={!usable} className="rounded-xl bg-[#0B6E52] py-3 disabled:opacity-40">بیبڕە</button>
      </div>
    </div>
  );
}
