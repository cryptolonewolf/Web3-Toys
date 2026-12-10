import { asset } from '../asset.js';
import { useState } from 'react';
// Simple cartoon pictures for toys, drawn in code so they stay sharp at any size.
// To add one: add a key below and use that key as "art" in src/data/toys.js.
const I = '#1f1b2e';
const W = '#fffdf5';
const s = { stroke: I, strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };

const Eyes = ({ x = 50, y = 50, gap = 12 }) => (
  <g>
    <circle cx={x - gap / 2} cy={y} r="3.4" fill={I} />
    <circle cx={x + gap / 2} cy={y} r="3.4" fill={I} />
    <path d={`M${x - 5} ${y + 7} q5 5 10 0`} fill="none" {...s} strokeWidth="3" />
  </g>
);

const art = {
  block: (
    <g>
      <path d="M50 14 84 32v36L50 86 16 68V32Z" fill="#6ec6ff" {...s} />
      <path d="M16 32 50 50l34-18M50 50v36" fill="none" {...s} />
      <path d="M50 14 84 32 50 50 16 32Z" fill="#a9ddff" {...s} />
      <Eyes x={33} y={60} gap={10} />
    </g>
  ),
  key: (
    <g>
      <circle cx="34" cy="40" r="20" fill="#ffd93d" {...s} />
      <circle cx="34" cy="40" r="7" fill={W} {...s} />
      <path d="M48 54 80 86M66 72l8-8M74 80l6-6" fill="none" {...s} strokeWidth="7" />
      <path d="M48 54 80 86M66 72l8-8M74 80l6-6" fill="none" stroke="#ffd93d" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  mask: (
    <g>
      <path d="M12 40c10-14 66-14 76 0-2 22-14 28-24 22-6-4-8-8-14-8s-8 4-14 8c-10 6-22 0-24-22Z" fill="#b9a2ff" {...s} />
      <ellipse cx="33" cy="44" rx="8" ry="6" fill={W} {...s} />
      <ellipse cx="67" cy="44" rx="8" ry="6" fill={W} {...s} />
      <circle cx="34" cy="45" r="2.6" fill={I} /><circle cx="68" cy="45" r="2.6" fill={I} />
      <path d="M44 70h12l-6 14Z" fill="#ff6b6b" {...s} />
    </g>
  ),
  balloon: (
    <g>
      <path d="M32 66 26 92M70 54l6 38" fill="none" {...s} strokeWidth="3" />
      <ellipse cx="32" cy="40" rx="20" ry="25" fill="#ff8fc7" {...s} />
      <ellipse cx="72" cy="34" rx="13" ry="17" fill="#ffd93d" {...s} />
      <path d="M22 30q4-8 10-10" fill="none" stroke={W} strokeWidth="4" strokeLinecap="round" />
      <Eyes x={32} y={42} gap={11} />
    </g>
  ),
  cake: (
    <g>
      <path d="M14 56 50 40l36 16v22L50 92 14 78Z" fill="#ffd8a8" {...s} />
      <path d="M14 56 50 70l36-14M50 70v22" fill="none" {...s} />
      <path d="M14 56 50 40l36 16-36 14Z" fill="#ff8fc7" {...s} />
      <path d="M50 40V22" {...s} /><path d="M50 22c-5-6 0-12 0-12s5 6 0 12Z" fill="#ff9f43" {...s} strokeWidth="3" />
      <circle cx="36" cy="54" r="3" fill="#ff6b6b" /><circle cx="62" cy="52" r="3" fill="#6ec6ff" /><circle cx="50" cy="60" r="3" fill="#7ddc8a" />
    </g>
  ),
  megaphone: (
    <g>
      <path d="M18 42h16l38-20v56L34 58H18Z" fill="#ff9f43" {...s} />
      <path d="M26 58l6 24h10l-4-24" fill="#ffd93d" {...s} />
      <rect x="72" y="20" width="10" height="60" rx="5" fill="#ff6b6b" {...s} />
      <path d="M88 34l6-4M90 50h6M88 66l6 4" {...s} strokeWidth="3" />
    </g>
  ),
  rocket: (
    <g>
      <path d="M50 8c18 14 20 40 12 60H38C30 48 32 22 50 8Z" fill={W} {...s} />
      <circle cx="50" cy="36" r="8" fill="#6ec6ff" {...s} />
      <path d="M38 52 24 68l14 2M62 52l14 16-14 2" fill="#ff6b6b" {...s} />
      <path d="M42 70c0 10 8 18 8 18s8-8 8-18Z" fill="#ffd93d" {...s} />
    </g>
  ),
  chain: (
    <g>
      <rect x="10" y="36" width="44" height="28" rx="14" fill="none" {...s} strokeWidth="9" />
      <rect x="10" y="36" width="44" height="28" rx="14" fill="none" stroke="#7ddc8a" strokeWidth="3" />
      <rect x="46" y="36" width="44" height="28" rx="14" fill="none" {...s} strokeWidth="9" />
      <rect x="46" y="36" width="44" height="28" rx="14" fill="none" stroke="#6ec6ff" strokeWidth="3" />
      <circle cx="78" cy="22" r="10" fill="#7ddc8a" {...s} strokeWidth="3" />
      <path d="M73 22l4 4 6-8" fill="none" {...s} strokeWidth="3" />
    </g>
  ),
  gas: (
    <g>
      <rect x="18" y="20" width="42" height="66" rx="8" fill="#b9a2ff" {...s} />
      <rect x="26" y="28" width="26" height="18" rx="4" fill={W} {...s} />
      <path d="M60 36h10l8 10v26a6 6 0 0 1-12 0V58h-6" fill="none" {...s} />
      <path d="M12 86h54" {...s} />
      <Eyes x={39} y={60} gap={10} />
    </g>
  ),
  fish: (
    <g>
      <path d="M14 50c14-22 46-22 60 0-14 22-46 22-60 0Z" fill="#6ec6ff" {...s} />
      <path d="M74 50 90 36v28Z" fill="#6ec6ff" {...s} />
      <path d="M26 44l6 6m0-6-6 6" {...s} strokeWidth="3" />
      <path d="M44 38q4 12 0 24M54 38q4 12 0 24" fill="none" {...s} strokeWidth="3" />
      <path d="M50 10v18" {...s} strokeWidth="2.5" /><path d="M50 28q-4 6 2 6" fill="none" {...s} strokeWidth="2.5" />
    </g>
  ),
  piggy: (
    <g>
      <ellipse cx="48" cy="56" rx="32" ry="24" fill="#ff8fc7" {...s} />
      <path d="M30 36l-4-12 14 8M58 32l8-10 2 14" fill="#ff8fc7" {...s} />
      <ellipse cx="80" cy="56" rx="7" ry="9" fill="#ffb3d9" {...s} />
      <path d="M40 34h18" {...s} strokeWidth="5" />
      <path d="M30 78v8M62 78v8" {...s} strokeWidth="6" />
      <circle cx="60" cy="50" r="3.4" fill={I} />
      <circle cx="34" cy="18" r="9" fill="#ffd93d" {...s} strokeWidth="3" />
    </g>
  ),
  parachute: (
    <g>
      <path d="M12 42C14 14 86 14 88 42c-6-6-14-6-19 0-5-6-14-6-19 0-5-6-14-6-19 0-5-6-13-6-19 0Z" fill="#ff9f43" {...s} />
      <path d="M50 42V20" stroke={W} strokeWidth="4" />
      <path d="M14 42l26 32M88 42 60 74M50 42v32" fill="none" {...s} strokeWidth="2.5" />
      <rect x="38" y="70" width="24" height="20" rx="4" fill="#ffd93d" {...s} />
      <path d="M50 70v20M38 80h24" stroke="#ff6b6b" strokeWidth="3" />
    </g>
  ),
  blocks: (
    <g>
      <rect x="14" y="56" width="30" height="30" rx="4" fill="#6ec6ff" {...s} />
      <rect x="48" y="56" width="30" height="30" rx="4" fill="#ffd93d" {...s} />
      <rect x="30" y="22" width="30" height="30" rx="4" fill="#ff8fc7" {...s} />
      <text x="29" y="78" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="18" fill={I}>A</text>
      <text x="63" y="78" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="18" fill={I}>B</text>
      <text x="45" y="44" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="18" fill={I}>C</text>
    </g>
  ),
  dice: (
    <g>
      <rect x="16" y="26" width="48" height="48" rx="10" fill={W} {...s} transform="rotate(-10 40 50)" />
      <rect x="50" y="44" width="36" height="36" rx="8" fill="#ff6b6b" {...s} transform="rotate(12 68 62)" />
      <circle cx="30" cy="42" r="4.5" fill={I} /><circle cx="42" cy="52" r="4.5" fill={I} /><circle cx="52" cy="62" r="4.5" fill={I} />
      <circle cx="62" cy="58" r="3.5" fill={W} /><circle cx="74" cy="68" r="3.5" fill={W} />
    </g>
  ),
  robot: (
    <g>
      <path d="M50 10v10" {...s} /><circle cx="50" cy="10" r="5" fill="#ff6b6b" {...s} strokeWidth="3" />
      <rect x="24" y="20" width="52" height="38" rx="10" fill="#b9a2ff" {...s} />
      <rect x="32" y="29" width="36" height="20" rx="6" fill={W} {...s} strokeWidth="3" />
      <circle cx="42" cy="39" r="3.4" fill={I} /><circle cx="58" cy="39" r="3.4" fill={I} />
      <rect x="30" y="62" width="40" height="26" rx="6" fill="#6ec6ff" {...s} />
      <path d="M30 70H18M70 70h12" {...s} strokeWidth="5" />
      <circle cx="50" cy="75" r="5" fill="#ffd93d" {...s} strokeWidth="3" />
    </g>
  ),
  trophy: (
    <g>
      <path d="M30 16h40v18c0 16-8 26-20 26S30 50 30 34Z" fill="#ffd93d" {...s} />
      <path d="M30 24H18c0 12 6 18 14 18M70 24h12c0 12-6 18-14 18" fill="none" {...s} />
      <path d="M44 60h12v12H44z" fill="#ffd93d" {...s} />
      <rect x="30" y="72" width="40" height="14" rx="4" fill="#ff9f43" {...s} />
      <path d="M50 26l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1Z" fill={W} {...s} strokeWidth="2" />
    </g>
  ),
  safe: (
    <g>
      <rect x="14" y="18" width="72" height="66" rx="10" fill="#7ddc8a" {...s} />
      <rect x="22" y="26" width="56" height="50" rx="6" fill="#b9f0c0" {...s} strokeWidth="3" />
      <circle cx="50" cy="51" r="14" fill={W} {...s} />
      <path d="M50 41v10l7 5" fill="none" {...s} strokeWidth="3" />
      <path d="M24 84v6M76 84v6" {...s} strokeWidth="6" />
    </g>
  ),
  jar: (
    <g>
      <rect x="28" y="12" width="44" height="12" rx="4" fill="#ff9f43" {...s} />
      <path d="M26 30c0-4 4-6 8-6h32c4 0 8 2 8 6v48c0 6-4 10-10 10H36c-6 0-10-4-10-10Z" fill="#dff4ff" {...s} />
      <circle cx="42" cy="72" r="8" fill="#ffd93d" {...s} strokeWidth="3" />
      <circle cx="58" cy="70" r="8" fill="#ffd93d" {...s} strokeWidth="3" />
      <circle cx="50" cy="56" r="8" fill="#ffd93d" {...s} strokeWidth="3" />
      <path d="M34 36v20" stroke={W} strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  chest: (
    <g>
      <path d="M12 46h76v36a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6Z" fill="#c8894a" {...s} />
      <path d="M12 46c0-20 16-30 38-30s38 10 38 30Z" fill="#e0a868" {...s} />
      <path d="M12 58h76" {...s} />
      <rect x="42" y="50" width="16" height="18" rx="3" fill="#ffd93d" {...s} />
      <circle cx="50" cy="59" r="2.6" fill={I} />
      <path d="M30 18v28M70 18v28" stroke={I} strokeWidth="4" />
    </g>
  ),
};

// Some names share a drawing until a picture file is added.
const alias = { top: 'cake', shield: 'safe', car: 'rocket', gift: 'chest', treasure: 'chest' };

// Picture files win: drop public/toys/<name>.png (white or clear background)
// and it replaces the drawing. White backgrounds blend into the tile.
const pictures = ['block', 'top', 'piggy', 'treasure', 'shield', 'rocket', 'car', 'robot', 'gift', 'megaphone', 'key'];

export default function ToyArt({ name, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (pictures.includes(name) && !failed) {
    return <img src={asset(`toys/${name}.png`)} alt="" aria-hidden="true" onError={() => setFailed(true)} className={`object-contain mix-blend-multiply ${className}`} draggable="false" />;
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {art[name] || art[alias[name]] || art.block}
    </svg>
  );
}
