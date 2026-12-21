import React from 'react';
import { Send } from 'lucide-react';

export const ContactCard: React.FC = () => (
  <div className="rounded-2xl p-4 text-center space-y-3 text-white bg-gradient-to-l from-[#312E81] to-[#0B6E52] shadow-sm">
    <div dir="ltr" className="text-base font-bold tracking-wide">💻 Mr. Tech Solution 📱</div>
    <a
      href="https://t.me/osamanzeermustafa"
      target="_blank"
      rel="noopener noreferrer"
      className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#0369A1] px-6 text-sm font-bold active:scale-95 transition-transform"
    >
      <Send className="w-4 h-4" />
      <span>پەیوەندی</span>
    </a>
  </div>
);
