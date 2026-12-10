import { asset } from '../asset.js';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Flame, Menu, Rocket, Store } from 'lucide-react';
import Modal from './Modal.jsx';
import { me } from '../data/learners.js';

function PlayerChip() {
  const [open, setOpen] = useState(false);
  const pct = Math.round((me.xp / me.xpNext) * 100);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-chip border-3 border-ink bg-paper py-1 pl-1 pr-3 shadow-small" aria-label={`Level ${me.level}, ${me.xp} XP, ${me.streak} day streak`}>
        <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-yellow font-display text-sm">{me.level}</span>
        <span className="hidden flex-col leading-none sm:flex">
          <span className="text-[11px] font-semibold">Level {me.level}</span>
          <span className="mt-1 h-2 w-16 overflow-hidden rounded-full border-2 border-ink bg-cream"><span className="block h-full bg-sky" style={{ width: `${pct}%` }} /></span>
        </span>
        <span className="flex items-center gap-0.5 text-sm font-bold"><Flame size={16} strokeWidth={3} className="fill-orange" />{me.streak}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Your player card">
        <p className="font-display text-2xl">Your player card</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[['Level', me.level, 'bg-yellow'], ['Streak', `${me.streak} days`, 'bg-orange'], ['Certificates', me.certificates, 'bg-mint']].map(([k, v, c]) => (
            <div key={k} className={`rounded-toy border-3 border-ink p-2 ${c}`}><div className="font-display text-xl">{v}</div><div className="text-xs font-semibold">{k}</div></div>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold">{me.xp} / {me.xpNext} XP to level {me.level + 1}</p>
        <div className="mt-1 h-4 overflow-hidden rounded-full border-3 border-ink bg-paper"><div className="h-full bg-sky" style={{ width: `${pct}%` }} /></div>
        <p className="mt-3 text-sm">Play one more toy today to keep your streak. Coins: {me.coins} (just for fun, no cash value).</p>
        <div className="mt-4 flex gap-2"><Link to="/my-shelf" className="btn-yellow" onClick={() => setOpen(false)}>My Shelf</Link><Link to="/settings" className="btn-white" onClick={() => setOpen(false)}>Settings</Link></div>
      </Modal>
    </>
  );
}

export default function TopBar() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const go = (e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`); };
  return (
    <header className="sticky top-0 z-40 border-b-3 border-ink bg-paper">
      <div className="mx-auto flex h-14 max-w-page items-center gap-2 px-4 sm:gap-3">
        <Link to="/" className="flex shrink-0 items-center gap-1.5" aria-label="web3.toys home">
          <img src={asset('logo.png')} alt="" className="h-9 w-9" />
          <span className="font-display text-xl tracking-wide max-[360px]:hidden">web3<span className="text-coral">.</span>toys</span>
        </Link>
        <form onSubmit={go} className="relative ml-1 hidden flex-1 md:block lg:max-w-md" role="search">
          <Search size={18} strokeWidth={3} className="absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a toy, a topic or a creator" className="h-10 w-full rounded-chip border-3 border-ink bg-cream pl-10 pr-3 text-sm font-medium placeholder:text-ink/50" aria-label="Search toys" />
        </form>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/search" className="grid h-10 w-10 place-items-center rounded-full border-3 border-ink bg-cream md:hidden" aria-label="Search"><Search size={18} strokeWidth={3} /></Link>
          <PlayerChip />
          <Link to="/launch" className="btn-yellow hidden py-1.5 text-sm lg:inline-flex"><Rocket size={16} strokeWidth={2.5} />Launch a toy</Link>
          <Link to="/claim" className="btn-coral hidden py-1.5 text-sm sm:inline-flex"><Store size={16} strokeWidth={2.5} />Claim my page</Link>
          <button onClick={() => setMenu(true)} className="grid h-10 w-10 place-items-center rounded-full border-3 border-ink bg-yellow lg:hidden" aria-label="Menu"><Menu size={20} strokeWidth={3} /></button>
        </div>
      </div>
      <Modal open={menu} onClose={() => setMenu(false)} title="Menu" side="right">
        <nav className="flex flex-col gap-2 p-5 pt-16" onClick={() => setMenu(false)}>
          {[['/launch', 'Launch a toy', 'btn-yellow'], ['/claim', 'Claim my page', 'btn-coral'], ['/shelf', 'Toy shelf', 'btn-white'], ['/paths', 'Learning paths', 'btn-white'], ['/creators', 'Creators', 'btn-white'], ['/leaderboard', 'Leaderboard', 'btn-white'], ['/pricing', 'Pricing', 'btn-white'], ['/sitemap', 'Every page', 'btn-white']].map(([to, l, c]) => (
            <Link key={to} to={to} className={`${c} justify-start`}>{l}</Link>
          ))}
        </nav>
      </Modal>
    </header>
  );
}
