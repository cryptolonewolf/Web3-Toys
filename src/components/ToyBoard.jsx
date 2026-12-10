import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, BadgeCheck, Sparkles, Award } from 'lucide-react';
import { toys, tabs, sortToys, toyOfTheDay, fmtPlays } from '../data/toys.js';
import { creatorById } from '../data/creators.js';
import { topics } from '../theme.js';
import ToyArt from './ToyArt.jsx';
import Modal from './Modal.jsx';
import { topicBg, TimeChip, RateChip, PlaysChip, CornerStickers } from './Stickers.jsx';

// The round arcade Play button that sits on every toy box.
const PlayBall = ({ big }) => (
  <span className={`grid place-items-center rounded-full border-3 border-ink bg-coral shadow-small ${big ? 'h-14 w-14' : 'h-9 w-9'}`}>
    <Play size={big ? 24 : 15} strokeWidth={3} className="ml-0.5 fill-ink" />
  </span>
);

function ToyTile({ toy, onOpen, featured }) {
  const big = featured ? 'lg:col-span-2 lg:row-span-2' : '';
  return (
    <button onClick={() => onOpen(toy)} className={`toy-tile toy-box relative flex h-full flex-col text-left ${big}`} aria-label={`${toy.name}, ${toy.minutes} minutes. Open`}>
      <CornerStickers flags={toy.flags} />
      {featured && (
        <span className="absolute -left-2 -top-2 z-10 flex -rotate-6 items-center gap-1 rounded-md border-2 border-ink bg-yellow px-1.5 py-0.5 text-[10px] font-bold uppercase shadow-small">
          <Sparkles size={11} strokeWidth={3} />Toy of the day
        </span>
      )}
      <div className={`dots relative flex flex-1 items-center justify-center overflow-hidden rounded-t-[15px] border-b-3 border-ink ${topicBg(toy.topic)}`}>
        <ToyArt name={toy.art} className={`toy-art h-[50px] w-[50px] sm:h-[62px] sm:w-[62px] ${featured ? 'lg:h-40 lg:w-40' : ''}`} />
        <span className="absolute bottom-1.5 right-1.5">{featured ? <><span className="lg:hidden"><PlayBall /></span><span className="hidden lg:block"><PlayBall big /></span></> : <PlayBall />}</span>
      </div>
      <div className="px-2 pb-1.5 pt-1 sm:pb-2 sm:pt-1.5">
        <p className={`truncate text-[13px] font-semibold sm:text-[14px] leading-tight ${featured ? 'lg:text-2xl lg:font-display lg:tracking-wide lg:font-normal' : ''}`}>{toy.name}</p>
        {featured && <p className="mt-0.5 hidden text-sm lg:block">{toy.blurb}</p>}
        {featured && <p className="mt-1 hidden text-xs font-semibold lg:block">by {creatorById[toy.creator].name}</p>}
        <div className="mt-1 flex gap-1 overflow-hidden"><TimeChip m={toy.minutes} /><RateChip r={toy.rating} /><span className="hidden sm:inline-flex"><PlaysChip n={toy.plays} /></span></div>
      </div>
    </button>
  );
}

function LaunchTile() {
  return (
    <Link to="/launch" className="toy-tile flex h-full flex-col items-center justify-center gap-1 rounded-toy border-3 border-dashed border-ink bg-paper/70 p-2 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full border-3 border-ink bg-yellow shadow-small"><Plus size={22} strokeWidth={3} /></span>
      <span className="font-display text-[15px] leading-none tracking-wide">Launch your toy</span>
      <span className="text-[11px] font-medium">Your idea, on this shelf</span>
    </Link>
  );
}

export function ToyDrawer({ toy, onClose }) {
  const c = toy && creatorById[toy.creator];
  return (
    <Modal open={!!toy} onClose={onClose} title={toy?.name || 'Toy'} side="right">
      {toy && (
        <div>
          <div className={`dots relative flex h-56 items-center justify-center border-b-3 border-ink ${topicBg(toy.topic)}`}>
            <ToyArt name={toy.art} className="h-40 w-40" />
            <span className="chip absolute bottom-3 left-4 text-xs">{topics[toy.topic].label}</span>
          </div>
          <div className="p-5">
            <h2 className="font-display text-3xl leading-none tracking-wide">{toy.name}</h2>
            <Link to={`/creators/${c.id}`} onClick={onClose} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline decoration-2 underline-offset-2">
              by {c.name}{c.verified && <BadgeCheck size={15} strokeWidth={2.5} className="fill-sky" />}
            </Link>
            <div className="mt-3 flex flex-wrap gap-1.5"><TimeChip m={toy.minutes} /><RateChip r={toy.rating} /><PlaysChip n={toy.plays} />
              {toy.flags.includes('sponsored') && <span className="chip">Sponsored</span>}</div>
            <p className="mt-3">{toy.blurb}</p>
            <div className="mt-4 rounded-toy border-3 border-ink bg-paper p-3">
              <p className="font-semibold">What you get</p>
              <ul className="mt-1 space-y-1 text-sm">
                <li>• A {toy.minutes} minute toy you play with your hands</li>
                <li>• A short quiz at the end</li>
                <li className="flex items-center gap-1">• A certificate you can share <Award size={14} strokeWidth={2.5} /></li>
              </ul>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <Link to={`/toy/${toy.slug}/play`} onClick={onClose} className="btn-coral py-3 text-lg"><Play size={20} strokeWidth={3} className="fill-ink" />Play now</Link>
              <Link to={`/toy/${toy.slug}`} onClick={onClose} className="btn-white">See the toy page</Link>
            </div>
            <p className="mt-3 text-center text-xs">No wallet needed. {fmtPlays(toy.plays)} plays so far.</p>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function ToyBoard() {
  const [tab, setTab] = useState('trending');
  const [topic, setTopic] = useState(null);
  const [open, setOpen] = useState(null);
  const totd = toys.find((t) => t.slug === toyOfTheDay);
  const list = useMemo(() => {
    let l = sortToys(toys, tab).filter((t) => !topic || t.topic === topic);
    if (tab === 'trending' && !topic) l = [totd, ...l.filter((t) => t !== totd)];
    return l;
  }, [tab, topic, totd]);
  const showTotd = tab === 'trending' && !topic;

  return (
    <section aria-label="Toy board" className="min-w-0">
      <div className="no-scrollbar sticky top-[59px] z-30 -mx-4 mb-2 flex gap-1.5 overflow-x-auto border-b-3 border-ink bg-cream/95 px-4 py-2 backdrop-blur sm:mx-0 sm:mb-3 sm:rounded-toy sm:border-3 sm:px-2 lg:items-center lg:gap-3 xl:overflow-visible">
        <div className="flex shrink-0 gap-1.5" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-chip border-3 border-ink px-3 py-1 text-[13px] font-semibold ${tab === t.id ? 'bg-ink text-cream' : 'bg-paper'}`}>{t.label}</button>
          ))}
        </div>
        <div className="flex shrink-0 gap-1.5 border-l-3 border-ink/20 pl-1.5 xl:ml-auto xl:border-0 xl:pl-0">
          {Object.entries(topics).map(([id, t]) => (
            <button key={id} onClick={() => setTopic(topic === id ? null : id)} aria-pressed={topic === id}
              className={`chip shrink-0 px-2.5 py-1 text-[12px] ${topic === id ? `${topicBg(id)} shadow-small` : 'bg-paper'}`}>
              <span className={`h-2.5 w-2.5 rounded-full border-2 border-ink ${topicBg(id)}`} />{t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-panel border-3 border-ink bg-[#f3e2c0] p-2 shadow-toy sm:p-3">
        <div className="shelf-grid grid grid-cols-2 gap-x-2 sm:grid-cols-3 sm:gap-x-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {list.map((t) => <ToyTile key={t.slug} toy={t} onOpen={setOpen} featured={showTotd && t === totd} />)}
          <LaunchTile />
        </div>
        {list.length === 0 && <p className="p-4 text-center font-semibold">No toys here yet. Be the first to launch one!</p>}
      </div>
      <ToyDrawer toy={open} onClose={() => setOpen(null)} />
    </section>
  );
}
