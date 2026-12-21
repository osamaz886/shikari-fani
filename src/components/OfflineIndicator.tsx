import React from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Dialect } from '../types';

interface OfflineIndicatorProps {
  dialect: Dialect;
  updateAvailable: boolean;
  onUpdate: () => void;
  onDismissUpdate: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  dialect,
  updateAvailable,
  onUpdate,
  onDismissUpdate,
}) => {
  const isOnline = useOnlineStatus();
  const t = UI_COPY[dialect];

  if (isOnline && !updateAvailable) return null;

  return (
    <div className="fixed bottom-16 md:bottom-5 start-4 end-4 md:start-auto md:end-5 z-40 flex flex-col gap-2 pointer-events-none">
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#F2D59B] dark:border-[#574018] bg-[#FEF6E7] dark:bg-[#291F0D] px-4 py-2.5 text-xs font-medium text-[#714504] dark:text-[#FCD34D] shadow-sm max-w-sm"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {updateAvailable && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] px-4 py-2.5 text-xs font-medium text-[#0F1D18] dark:text-[#EFF4F2] shadow-md max-w-sm"
        >
          <span>{t.updateReady}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUpdate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] px-3 py-1.5 font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.updateNow}
            </button>
            <button
              type="button"
              onClick={onDismissUpdate}
              className="p-1.5 rounded-lg text-[#5E7169] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
