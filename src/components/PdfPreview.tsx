import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Dialect } from '../types';
import { MathText, SolutionCardBody } from './MathText';

export interface PdfPreviewData {
  question: string;
  image?: string;
  answer: string;
  dialect: Dialect;
}

/** Shows the pages first; the PDF is made only after the student has looked. */
export function PdfPreview({ data, onClose }: { data: PdfPreviewData; onClose: () => void }) {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    root.classList.remove('dark'); // paper is always white
    document.body.classList.add('pdf-open');
    return () => {
      document.body.classList.remove('pdf-open');
      if (wasDark) root.classList.add('dark');
    };
  }, []);

  return createPortal(
    <div className="pdf-preview fixed inset-0 z-[90] overflow-y-auto bg-white text-[#0F1D18]">
      <div dir="rtl" className="pdf-bar sticky top-0 z-10 flex gap-2 border-b border-[#DCE3DF] bg-white p-3">
        <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-[#DCE3DF] py-2.5 text-sm font-bold">گەڕانەوە</button>
        <button type="button" onClick={() => window.print()} className="flex-1 rounded-xl bg-[#0B6E52] py-2.5 text-sm font-bold text-white">بیکە بە PDF</button>
      </div>
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        <div dir="rtl" className="font-bold">
          <MathText text={data.question} />
        </div>
        {data.image && <img src={data.image} alt="" className="max-h-72 max-w-full" />}
        <SolutionCardBody text={data.answer} dialect={data.dialect} />
      </div>
    </div>,
    document.body,
  );
}
