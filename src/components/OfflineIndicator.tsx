import React from 'react';
import { WifiOff } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Dialect } from '../types';

interface OfflineIndicatorProps {
  dialect: Dialect;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ dialect }) => {
  const isOnline = useOnlineStatus();
  const t = UI_COPY[dialect];

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 md:bottom-5 start-4 end-4 md:start-auto md:end-5 z-40 flex flex-col gap-2 pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#F2D59B] dark:border-[#574018] bg-[#FEF6E7] dark:bg-[#291F0D] px-4 py-2.5 text-xs font-medium text-[#714504] dark:text-[#FCD34D] shadow-sm max-w-sm"
      >
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>{t.offlineBanner}</span>
      </div>
    </div>
  );
};
