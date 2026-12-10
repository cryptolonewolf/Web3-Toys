import { asset } from '../asset.js';
import { useState } from 'react';

// Shows a mascot from public/mascots. If the file is missing, a friendly
// coloured shape takes its place so the page never breaks.
export default function Mascot({ name, alt, className = '', color = '#ffd93d' }) {
  const [missing, setMissing] = useState(false);
  if (missing) {
    return (
      <div className={`grid place-items-center ${className}`} role="img" aria-label={alt}>
        <svg viewBox="0 0 100 100" className="w-full h-full max-h-full">
          <path d="M50 6 88 28v44L50 94 12 72V28Z" fill={color} stroke="#1f1b2e" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="40" cy="46" r="4" fill="#1f1b2e" /><circle cx="60" cy="46" r="4" fill="#1f1b2e" />
          <path d="M42 60q8 7 16 0" fill="none" stroke="#1f1b2e" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  return <img src={asset(`mascots/${name}.png`)} alt={alt} onError={() => setMissing(true)} className={`object-contain ${className}`} draggable="false" />;
}
