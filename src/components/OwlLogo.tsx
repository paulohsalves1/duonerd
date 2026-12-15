import React from 'react';

interface OwlLogoProps {
  className?: string;
}

export const OwlLogo: React.FC<OwlLogoProps> = ({ className = 'w-12 h-12' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className}>
      <rect width="512" height="512" rx="112" fill="#0D1318" />
      <rect x="24" y="24" width="464" height="464" rx="96" fill="#141E26" stroke="#1E2D38" strokeWidth="4" />
      <path
        d="M132 140 L185 182 C210 168 232 162 256 162 C280 162 302 168 327 182 L380 140 L362 215 C376 238 384 264 384 292 C384 366 326 410 256 432 C186 410 128 366 128 292 C128 264 136 238 150 215 Z"
        fill="none"
        stroke="#9BE529"
        strokeWidth="18"
        strokeLinejoin="round"
      />
      <polygon points="264,182 236,226 258,226 246,262 280,216 258,216" fill="#F5B82E" />
      <circle cx="198" cy="292" r="54" fill="#0D1318" stroke="#F5B82E" strokeWidth="16" />
      <circle cx="314" cy="292" r="54" fill="#0D1318" stroke="#F5B82E" strokeWidth="16" />
      <path d="M252 292 Q256 284 260 292" fill="none" stroke="#F5B82E" strokeWidth="14" strokeLinecap="round" />
      <line x1="126" y1="288" x2="144" y2="290" stroke="#F5B82E" strokeWidth="14" strokeLinecap="round" />
      <line x1="368" y1="290" x2="386" y2="288" stroke="#F5B82E" strokeWidth="14" strokeLinecap="round" />
      <circle cx="198" cy="292" r="22" fill="#9BE529" />
      <circle cx="205" cy="285" r="7" fill="#0D1318" />
      <circle cx="314" cy="292" r="22" fill="#9BE529" />
      <circle cx="321" cy="285" r="7" fill="#0D1318" />
      <polygon points="240,348 272,348 256,378" fill="#F5B82E" />
    </svg>
  );
};
