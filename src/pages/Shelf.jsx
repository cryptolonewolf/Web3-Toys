import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { toys, chapters } from '../data/toys.js';
import { creatorById } from '../data/creators.js';
import { ToyTile, LaunchTile, ToyDrawer } from '../components/ToyBoard.jsx';
import ToyArt from '../components/ToyArt.jsx';
import Mascot from '../components/Mascot.jsx';
import { bg } from '../components/Stickers.jsx';

const sorts = [['popular', 'Most played'], ['rating', 'Top rated'], ['short', 'Shortest']];
const lengths = [['any', 'Any length'], ['5', '5 min or less'], ['10', '6 to 10 min']];

const Pill = ({ on, onClick, children }) => (
  <button onClick={onClick} aria-pressed={on}
    className={`flex shrink-0 items-center gap-1.5 rounded-chip border-2 border-ink px-3 py-1 text-[13px] font-semibold ${on ? 'bg-ink text-cream' : 'bg-paper'}`}>{children}</button>
);

export default function Shelf() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(null);
  const q = params.get('q') || '';
  const cat = params.get('cat') || 'all';
  const shelf = params.get('shelf') || '';
  const sort = params.get('sort') || 'popular';
  const len = params.get('len') || 'any';
  const hideSoon = params.get('soon') === 'hide';

  const set = (k, v, extra = {}) => {
    const n = new URLSearchParams(params);
    if (!v || v === 'all' || v === 'any' || (k === 'sort' && v === 'popular')) n.delete(k); else n.set(k, v);
    Object.entries(extra).forEach(([a, b]) => (b ? n.set(a, b) : n.delete(a)));
    setParams(n, { replace: true });
  };

  const ch = chapters.find((c) => c.id === cat);
  const list = useMemo(() => {
    const words = q.toLowerCase().trim();
    let l = toys.filter((t) => {
      if (cat !== 'all' && t.chapter !== cat) return false;
      if (shelf && t.shelf !== shelf) return false;
      if (hideSoon && t.flags.includes('soon')) return false;
      if (len === '5' && t.minutes > 5) return false;
      if (len === '10' && (t.minutes <= 5 || t.minutes > 10)) return false;
      if (words) {
        const hay = `${t.name} ${t.blurb} ${creatorById[t.creator]?.name}`.toLowerCase();
        if (!words.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const key = { popular: (a, b) => b.plays - a.plays, rating: (a, b) => b.rating - a.rating, short: (a, b) => a.minutes - b.minutes }[sort];
    const soon = (t) => (t.flags.includes('soon') ? 1 : 0);
    return l.sort((a, b) => soon(a) - soon(b) || key(a, b));
  }, [q, cat, shelf, sort, len, hideSoon]);

  const filtered = q || cat !== 'all' || shelf || len !== 'any' || hideSoon;

  return (
    <main className="mx-auto max-w-page px-4 pb-10 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl leading-none tracking-wide">Toy shelf</h1>
          <p className="mt-1 text-sm">Every toy in the shop. A few minutes each, no wallet needed.</p>
        </div>
        <form onSubmit={(e) => e.preventDefault()} className="flex w-full items-center gap-2 rounded-chip border-3 border-ink bg-paper px-3 py-1.5 sm:w-80">
          <Search size={18} strokeWidth={2.5} />
          <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search toys" aria-label="Search toys" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          {q && <button type="button" onClick={() => set('q', '')} aria-label="Clear search"><X size={16} strokeWidth={3} /></button>}
        </form>
      </div>

      <div className="sticky top-[59px] z-30 -mx-4 mt-4 space-y-2 border-b-3 border-ink bg-cream/95 px-4 py-2 backdrop-blur">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          <Pill on={cat === 'all'} onClick={() => set('cat', 'all', { shelf: '' })}>All <span className="opacity-60">{toys.length}</span></Pill>
          {chapters.map((c) => (
            <Pill key={c.id} on={cat === c.id} onClick={() => set('cat', c.id, { shelf: '' })}>
              <span className={`grid h-5 w-5 place-items-center rounded-full border-2 border-ink ${bg(c.color)}`}><ToyArt name={c.icon} className="h-3.5 w-3.5" /></span>
              {c.title} <span className="opacity-60">{toys.filter((t) => t.chapter === c.id).length}</span>
            </Pill>
          ))}
        </div>
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {ch && ch.shelves.length > 1 && ch.shelves.map((s) => (
            <Pill key={s.id} on={shelf === s.id} onClick={() => set('shelf', shelf === s.id ? '' : s.id)}>{s.title}</Pill>
          ))}
          <select value={len} onChange={(e) => set('len', e.target.value)} aria-label="Length" className="shrink-0 rounded-chip border-2 border-ink bg-paper px-2 py-1 text-[13px] font-semibold">
            {lengths.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort" className="shrink-0 rounded-chip border-2 border-ink bg-paper px-2 py-1 text-[13px] font-semibold">
            {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Pill on={hideSoon} onClick={() => set('soon', hideSoon ? '' : 'hide')}>Hide coming soon</Pill>
          {filtered && <button onClick={() => setParams({}, { replace: true })} className="shrink-0 px-2 text-[13px] font-semibold underline">Clear all</button>}
        </div>
      </div>

      <p className="mt-3 text-sm font-semibold" aria-live="polite">{list.length} {list.length === 1 ? 'toy' : 'toys'}</p>
      {list.length ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {list.map((t) => <ToyTile key={t.slug} toy={t} onOpen={setOpen} />)}
          {(cat === 'all' || cat === 'build') && !q && <LaunchTile />}
        </div>
      ) : (
        <div className="toy-box mx-auto mt-6 max-w-md p-6 text-center">
          <Mascot name="bear_megaphone" alt="" className="mx-auto h-28 w-28" />
          <p className="mt-2 font-display text-2xl tracking-wide">No toys match</p>
          <p className="mt-1 text-sm">Barry looked everywhere. Try fewer filters.</p>
          <button className="btn-yellow mt-4" onClick={() => setParams({}, { replace: true })}>Show every toy</button>
        </div>
      )}
      <ToyDrawer toy={open} onClose={() => setOpen(null)} />
    </main>
  );
}
