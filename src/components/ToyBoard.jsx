import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, BadgeCheck, Award, Bell } from 'lucide-react';
import { toys, chapters, fmtPlays } from '../data/toys.js';
import { creatorById } from '../data/creators.js';
import ToyArt from './ToyArt.jsx';
import Modal from './Modal.jsx';
import { bg, TimeChip, RateChip, PlaysChip, CornerStickers } from './Stickers.jsx';

const shelfTitle = Object.fromEntries(chapters.flatMap((c) => c.shelves.map((s) => [s.id, s.title])));

// The small round arcade Play button on every toy box.
const PlayBall = () => (
  <span className="grid h-8 w-8 place-items-center rounded-full border-3 border-ink bg-coral">
    <Play size={13} strokeWidth={3} className="ml-0.5 fill-ink" />
  </span>
);

export function ToyTile({ toy, onOpen }) {
  const soon = toy.flags.includes('soon');
  return (
    <button onClick={() => onOpen(toy)} className={`toy-tile toy-box relative flex h-full flex-col text-left ${soon ? 'opacity-70' : ''}`} aria-label={`${toy.name}${soon ? ', coming soon' : `, ${toy.minutes} minutes`}. Open`}>
      <CornerStickers flags={toy.flags} />
      <div className="relative flex aspect-[27/10] items-center justify-center overflow-hidden rounded-t-[15px] border-b-3 border-ink bg-cream">
        {toy.cover
          ? <img src={toy.cover} alt="" loading="lazy" className={`toy-art h-full w-full object-cover ${soon ? 'grayscale' : ''}`} />
          : <ToyArt name={toy.art} className={`toy-art h-[70%] w-[70%] ${soon ? 'grayscale' : ''}`} />}
      </div>
      <div className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 sm:pb-2 sm:pt-1.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight sm:text-[14px]">{toy.name}</p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-ink/60">{soon ? 'Coming soon' : `${toy.minutes} min · ${shelfTitle[toy.shelf]}`}</p>
        </div>
        {!soon && <PlayBall />}
      </div>
    </button>
  );
}

export function LaunchTile() {
  return (
    <Link to="/launch" className="toy-tile flex min-h-[110px] flex-col items-center justify-center gap-1 rounded-toy border-3 border-dashed border-ink/60 p-2 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-full border-3 border-ink bg-paper"><Plus size={20} strokeWidth={3} /></span>
      <span className="text-[14px] font-semibold leading-tight">Launch your toy</span>
      <span className="text-[11px] text-ink/60">Your idea, on this shelf</span>
    </Link>
  );
}

export function ToyDrawer({ toy, onClose }) {
  const c = toy && creatorById[toy.creator];
  const soon = toy?.flags.includes('soon');
  return (
    <Modal open={!!toy} onClose={onClose} title={toy?.name || 'Toy'} side="right">
      {toy && (
        <div>
          <div className="relative flex aspect-[27/10] items-center justify-center overflow-hidden border-b-3 border-ink bg-paper">
            {toy.cover ? <img src={toy.cover} alt="" className="h-full w-full object-cover" /> : <ToyArt name={toy.art} className="h-[70%] w-[70%]" />}
            <span className="chip absolute bottom-3 left-4 text-xs">{shelfTitle[toy.shelf]}</span>
          </div>
          <div className="p-5">
            <h2 className="font-display text-3xl leading-none tracking-wide">{toy.name}</h2>
            <Link to={`/creators/${c.id}`} onClick={onClose} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline decoration-2 underline-offset-2">
              by {c.name}{c.verified && <BadgeCheck size={15} strokeWidth={2.5} />}
            </Link>
            {!soon && <div className="mt-3 flex flex-wrap gap-1.5"><TimeChip m={toy.minutes} /><RateChip r={toy.rating} /><PlaysChip n={toy.plays} />
              {toy.flags.includes('sponsored') && <span className="chip">Sponsored</span>}</div>}
            <p className="mt-3">{toy.blurb}</p>
            {soon ? (
              <div className="mt-5 flex flex-col gap-2">
                <p className="text-sm">This toy is still being built.</p>
                <Link to="/signin" onClick={onClose} className="btn-yellow"><Bell size={18} strokeWidth={2.5} />Tell me when it is ready</Link>
              </div>
            ) : (
              <>
                <ul className="mt-4 space-y-1 rounded-toy border-3 border-ink bg-paper p-3 text-sm">
                  <li>• A {toy.minutes} minute toy you play with your hands</li>
                  <li>• A short quiz at the end</li>
                  <li className="flex items-center gap-1">• A certificate you can share <Award size={14} strokeWidth={2.5} /></li>
                </ul>
                <div className="mt-5 flex flex-col gap-2">
                  <Link to={`/toy/${toy.slug}/play`} onClick={onClose} className="btn-coral py-3 text-lg"><Play size={20} strokeWidth={3} className="fill-ink" />Play now</Link>
                  <Link to={`/toy/${toy.slug}`} onClick={onClose} className="btn-white">See the toy page</Link>
                </div>
                <p className="mt-3 text-center text-xs">No wallet needed. {fmtPlays(toy.plays)} plays so far.</p>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Chapter({ ch, onOpen }) {
  const [shelf, setShelf] = useState(null);
  const isSoon = (t) => (t.flags.includes('soon') ? 1 : 0);
  const list = toys.filter((t) => t.chapter === ch.id && (!shelf || t.shelf === shelf)).sort((a, b) => isSoon(a) - isSoon(b));
  return (
    <section id={`ch-${ch.id}`} className="scroll-mt-[120px] border-t-3 border-dashed border-ink/20 pt-3 first:border-0 first:pt-0">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className={`grid h-9 w-9 place-items-center rounded-lg border-3 border-ink ${bg(ch.color)}`}><ToyArt name={ch.icon} className="h-6 w-6" /></span>
        <div className="mr-auto">
          <h2 className="font-display text-2xl leading-none tracking-wide">{ch.title}</h2>
          <p className="text-[13px] text-ink/70">{ch.line}</p>
        </div>
        {ch.shelves.length > 1 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {[{ id: null, title: 'All' }, ...ch.shelves].map((s) => (
              <button key={s.title} onClick={() => setShelf(s.id)} aria-pressed={shelf === s.id}
                className={`shrink-0 rounded-chip border-2 border-ink px-2.5 py-0.5 text-[12px] font-semibold ${shelf === s.id ? 'bg-ink text-cream' : 'bg-paper'}`}>{s.title}</button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {list.map((t) => <ToyTile key={t.slug} toy={t} onOpen={onOpen} />)}
        {ch.id === 'build' && !shelf && <LaunchTile />}
      </div>
    </section>
  );
}

export default function ToyBoard() {
  const [open, setOpen] = useState(null);
  return (
    <section aria-label="Toys by category" className="min-w-0">
      <nav className="no-scrollbar sticky top-[59px] z-30 -mx-4 mb-3 flex gap-1.5 overflow-x-auto border-b-3 border-ink bg-cream/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-toy sm:border-3 sm:px-2" aria-label="Categories">
        {chapters.map((c) => (
          <a key={c.id} href={`#ch-${c.id}`} className="flex shrink-0 items-center gap-1.5 rounded-chip border-3 border-ink bg-paper py-0.5 pl-0.5 pr-3 text-[13px] font-semibold">
            <span className={`grid h-6 w-6 place-items-center rounded-full border-2 border-ink ${bg(c.color)}`}><ToyArt name={c.icon} className="h-4 w-4" /></span>{c.title}
            <span className="text-ink/50">{toys.filter((t) => t.chapter === c.id).length}</span>
          </a>
        ))}
        <Link to="/paths" className="ml-auto flex shrink-0 items-center rounded-chip border-3 border-ink bg-paper px-3 py-0.5 text-[13px] font-semibold">Learning paths</Link>
      </nav>
      <div className="space-y-5">
        {chapters.map((c) => <Chapter key={c.id} ch={c} onOpen={setOpen} />)}
      </div>
      <ToyDrawer toy={open} onClose={() => setOpen(null)} />
    </section>
  );
}
