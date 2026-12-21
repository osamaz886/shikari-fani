import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface PWAInstallButtonProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  variant?: 'header' | 'card' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  variant = 'header',
}) => {
  const [showGuide, setShowGuide] = useState(false);

  if (variant === 'card') {
    if (isInstalled) {
      return (
        <div className="rounded-2xl border border-[#B6DFCE] dark:border-[#1C4E3D] bg-[#EAF6F1] dark:bg-[#0E2920] p-5 flex items-start gap-4">
          <CheckCircle2 className="w-5 h-5 text-[#0B6E52] dark:text-[#34D399] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#073B2C] dark:text-[#ECFDF5]">
              ئەپەکە دامەزراوە
            </h3>
            <p className="text-sm text-[#1E5341] dark:text-[#A7F3D0] leading-relaxed">
              تۆ ئێستا لە دۆخی ئەپی سەربەخۆدا (Standalone) شیکاری فەنی بەکاردەهێنیت. فەنەکان، تاقیکردنەوەکان و پاشەکەوتکراوەکان بەبێ ئینتەرنێتیش کار دەکەن.
            </p>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-4">
            <BrandMark className="w-12 h-12 shrink-0" />
            <div className="min-w-0 space-y-1">
              <h3 className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
                دامەزراندنی شیکاری فەنی وەک ئەپ (PWA)
              </h3>
              <p className="text-sm text-[#44564F] dark:text-[#A8B9B2] leading-relaxed">
                بیکە سەر شاشەی سەرەکی مۆبایل یان کۆمپیوتەرەکەت بۆ کردنەوەی خێرا و دەستگەیشتن بە کتێبخانەی فەنەکان و پاشەکەوتکراوەکان بەبێ ئینتەرنێت.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isInstallable ? (
              <button
                type="button"
                onClick={onInstall}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                دامەزراندن ئێستا
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                {isIOS ? 'ڕێنمایی دامەزراندن لە ئایفۆن' : 'چۆنیەتی دامەزراندن'}
              </button>
            )}
          </div>
        </div>
        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={onInstall}
        className={
          variant === 'compact'
            ? 'min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
        aria-label="دامەزراندنی ئەپ"
      >
        <Download className="w-4 h-4" />
        <span>دامەزراندن</span>
      </button>
    );
  }

    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] text-[#0F1D18] dark:text-[#EFF4F2] px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>دامەزراندن</span>
        </button>
        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
};

interface InstallGuideModalProps {
  isIOS: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ isIOS, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121B18] border border-[#DCE3DF] dark:border-[#24332E] p-6 pb-8 sm:pb-6 space-y-5 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#DCE3DF] dark:bg-[#2A3B35] mx-auto sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="w-10 h-10 shrink-0" />
            <h3 id="install-guide-title" className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
              {isIOS ? 'دامەزراندن لە ئایفۆن و ئایپاد' : 'دامەزراندنی شیکاری فەنی'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#5E7169] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] cursor-pointer"
            aria-label="داخستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#35463F] dark:text-[#C4D2CC]">
          ئەگەر لینکەکەت لە ناو تەلەگرامەوە کردووەتەوە، سەرەتا لە {isIOS ? 'Safari' : 'Chrome'} بیکەرەوە.
        </p>

        {isIOS ? (
          <ol className="space-y-3 text-sm text-[#35463F] dark:text-[#C4D2CC] leading-relaxed">
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                1.
              </span>
              <span>
                لە وێبگەڕی <strong>Safari</strong>، کرتە لە دوگمەی{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
                  هاوبەشکردن <Share className="w-3.5 h-3.5" />
                </span>{' '}
                بکە لە خوارەوەی شاشە.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                2.
              </span>
              <span>
                بڕۆ خوارەوە و <strong>Add to Home Screen</strong> هەڵبژێرە.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                3.
              </span>
              <span>
                لە سەرەوە کرتە لە <strong>Add</strong> بکە بۆ زیادکردنی ئەپەکە.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-[#35463F] dark:text-[#C4D2CC] leading-relaxed">
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                1.
              </span>
              <span>
                پەڕەکە لە وێبگەڕی <strong>Chrome</strong> یان <strong>Edge</strong> بە تەواوی بکەرەوە.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                2.
              </span>
              <span>
                لە مۆبایل کرتە لە لیستی <strong>⋮</strong> بکە و <strong>Install app</strong> یان <strong>Add to Home screen</strong> هەڵبژێرە. لە کۆمپیوتەر ئایکۆنی دامەزراندن لە کۆتایی شوێنی ناونیشان کرتە بکە.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs tabular-nums text-[#0B6E52] dark:text-[#34D399] font-semibold pt-1">
                3.
              </span>
              <span>
                پاش دامەزراندن، بەبێ ئینتەرنێتیش فەنەکان و پرسیارە پاشەکەوتکراوەکان دەکرێنەوە.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#ECF1EE] dark:bg-[#192521] hover:bg-[#DCE3DF] dark:hover:bg-[#24332E] text-sm font-semibold text-[#0F1D18] dark:text-[#EFF4F2] transition-colors cursor-pointer"
        >
          تێگەیشتم
        </button>
      </div>
    </div>
  );
};
