import { Clock, Star, Play } from 'lucide-react';
import { topics } from '../theme.js';
import { fmtPlays } from '../data/toys.js';

export const bg = (c) => ({ yellow: 'bg-yellow', pink: 'bg-pink', sky: 'bg-sky', orange: 'bg-orange', mint: 'bg-mint', lilac: 'bg-lilac', coral: 'bg-coral', paper: 'bg-paper' }[c] || 'bg-yellow');
export const topicBg = (t) => bg(topics[t]?.color);

export const TimeChip = ({ m }) => <span className="chip"><Clock size={11} strokeWidth={3} />{m} min</span>;
export const RateChip = ({ r }) => <span className="chip"><Star size={11} strokeWidth={3} className="fill-yellow" />{r}</span>;
export const PlaysChip = ({ n }) => <span className="chip"><Play size={10} strokeWidth={3} className="fill-ink" />{fmtPlays(n)}</span>;

const corner = {
  new: ['New', 'bg-coral -rotate-6'],
  hot: ['Hot', 'bg-yellow rotate-6'],
  soon: ['Soon', 'bg-paper rotate-3'],
  sponsored: ['Sponsored', 'bg-paper -rotate-3'],
};
export function CornerStickers({ flags }) {
  if (!flags?.length) return null;
  return (
    <div className="absolute -right-2 -top-2 z-10 flex flex-col items-end gap-1">
      {flags.map((f) => (
        <span key={f} className={`rounded-md border-2 border-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-small ${corner[f][1]}`}>{corner[f][0]}</span>
      ))}
    </div>
  );
}
