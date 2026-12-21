import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sf-mark-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F8060" />
          <stop offset="100%" stopColor="#064837" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14.5" fill="url(#sf-mark-bg)" />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="10"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.2"
        strokeWidth="1.2"
      />
      <path
        d="M 18.5 48 C 19.8 52.5, 25.6 51.2, 27.5 38.4 C 29.4 25.6, 33.3 12.8, 38.4 12.8 C 41 12.8, 42.2 14.7, 42.2 16"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <line
        x1="34.2"
        y1="45.8"
        x2="49"
        y2="45.8"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 34.6 45.4 Q 42 45.4 48 29.4"
        fill="none"
        stroke="#A7F3D0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="48" cy="29.4" r="2.6" fill="#D1FAE5" />
    </svg>
  );
};
