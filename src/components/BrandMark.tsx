import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs><linearGradient id="zk-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4F46E5"/><stop offset="1" stopColor="#0B8A64"/></linearGradient></defs>
    <rect width="64" height="64" rx="15" fill="url(#zk-bg)"/>
    <g transform="translate(32 32) scale(1) translate(-32 -32)">
    <path d="M32 33C26 28.5 18 28 11 30v20c7-2 15-1.500 21 3 6-4.500 14-5 21-3V30c-7-2-15-1.500-21 3z" fill="#fff"/>
    <path d="M32 33v20" stroke="#4F46E5" strokeWidth="1.8"/>
    <path d="M32 7l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FCD34D"/>
    <circle cx="47" cy="11" r="2.2" fill="#FDE68A"/><circle cx="17" cy="20" r="1.7" fill="#FDE68A"/>
    </g>
  </svg>
);
