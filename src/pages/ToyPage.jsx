import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Heart, Share2, BadgeCheck, Bell, Check, X, RotateCcw, Award, ListChecks, Gamepad2, ChevronRight } from 'lucide-react';
import { toys, chapters, fmtPlays } from '../data/toys.js';
import { creatorById } from '../data/creators.js';
import { tasteFor } from '../data/tastes.js';
import { ladder } from '../data/earn.js';
import { ToyTile, ToyDrawer } from '../components/ToyBoard.jsx';
import ToyArt from '../components/ToyArt.jsx';
import Mascot from '../components/Mascot.jsx';
import { bg, TimeChip, RateChip, PlaysChip, CornerStickers } from '../components/Stickers.jsx';

const shelfOf = (t) => chapters.find((c) => c.id === t.chapter)?.shelves.find((s) => s.id === t.shelf);

// Three cards, two buttons: a 30 second taste of the toy.
function Taste({ toy }) {
  const { labels, cards } = tasteFor(toy.slug);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const done = i >= cards.length;
  const choose = (k) => { if (pick !== null) return; setPick(k); if (k === cards[i][1]) setScore((s) => s + 1); };
  const next = () => { setPick(null); setI(i + 1); };
  const again = () => { setI(0); setPick(null); setScore(0); };

  return (
    <section className="panel flex flex-col" aria-labelledby="taste-title">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg border-3 border-ink bg-yellow"><Gamepad2 size={16} strokeWidth={2.5} /></span>
        <h2 id="taste-title" className="panel-title mr-auto">Try a quick taste</h2>
        <span className="chip">{done ? 'Done' : `${i + 1} of ${cards.length}`}</span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {cards.map((_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full border border-ink ${k < i || done ? 'bg-ink' : k === i ? 'bg-yellow' : 'bg-cream'}`} />)}
      </div>

      {!done ? (
        <div className="mt-3 flex flex-1 flex-col">
          <div className="grid min-h-[96px] flex-1 place-items-center rounded-toy border-3 border-ink bg-cream p-4 text-center">
            <p className="text-[17px] font-semibold leading-snug">{cards[i][0]}</p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {labels.map((l, k) => {
              const right = pick !== null && k === cards[i][1];
              const wrong = pick === k && k !== cards[i][1];
              return (
                <button key={l} onClick={() => choose(k)} disabled={pick !== null}
                  className={`btn py-2.5 text-[15px] ${right ? 'bg-mint' : wrong ? 'bg-coral' : 'bg-paper'} disabled:hover:translate-y-0`}>
                  {right && <Check size={16} strokeWidth={3} />}{wrong && <X size={16} strokeWidth={3} />}{l}
                </button>
              );
            })}
          </div>
          <div className="mt-2 min-h-[48px]" aria-live="polite">
            {pick !== null && (
              <div className="flex items-start gap-2">
                <p className="flex-1 text-sm"><b>{pick === cards[i][1] ? 'Nice!' : 'Not quite.'}</b> {cards[i][2]}</p>
                <button className="btn-yellow shrink-0 px-3 py-1.5 text-sm" onClick={next}>{i + 1 < cards.length ? 'Next' : 'See score'}</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-1 flex-col items-center justify-center text-center">
          <Mascot name={score === cards.length ? 'bull_trophy' : 'bull_wave'} alt="" className="h-24 w-24" />
          <p className="mt-1 font-display text-3xl tracking-wide">{score} of {cards.length}</p>
          <p className="text-sm">{score === cards.length ? 'Sharp! The full toy goes deeper.' : 'Good start. The full toy shows you why.'}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Link to={`/toy/${toy.slug}/play`} className="btn-coral"><Play size={16} strokeWidth={3} className="fill-ink" />Play the full toy</Link>
            <button className="btn-white" onClick={again}><RotateCcw size={16} strokeWidth={2.5} />Again</button>
          </div>
        </div>
      )}
      <p className="mt-2 text-[11px] text-ink/60">Just for fun. This taste does not count toward your certificate.</p>
    </section>
  );
}

// Play, quiz, certificate: the three steps every toy has.
function QuizPanel({ toy }) {
  const steps = [
    [Gamepad2, 'Play', `About ${toy.minutes} minutes, with your hands.`],
    [ListChecks, 'Quiz', '6 short questions. Score 70% to pass.'],
    [Award, 'Certificate', 'Share it. Anyone can check it is real.'],
  ];
  return (
    <section className="panel" aria-labelledby="quiz-title">
      <h2 id="quiz-title" className="panel-title">The quiz and certificate</h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {steps.map(([Icon, t, d], k) => (
          <li key={t} className="flex items-start gap-2 rounded-toy border-3 border-ink bg-cream p-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-3 border-ink bg-paper"><Icon size={15} strokeWidth={2.5} /></span>
            <div><p className="text-sm font-semibold">{k + 1}. {t}</p><p className="text-xs">{d}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold">Your level:</span>
        {ladder.map(([n, d, c]) => <span key={n} title={d} className={`rounded-chip border-2 border-ink px-2.5 py-0.5 font-display text-sm tracking-wide ${c}`}>{n}</span>)}
      </div>
      <p className="mt-2 text-xs text-ink/70">Free players get one quiz try a day. Pro players can retry any time.</p>
    </section>
  );
}

function NotFound() {
  return (
    <main className="mx-auto max-w-page px-4 py-10">
      <div className="toy-box mx-auto max-w-md p-6 text-center">
        <Mascot name="bear_megaphone" alt="" className="mx-auto h-28 w-28" />
        <h1 className="mt-2 font-display text-3xl tracking-wide">We can't find that toy</h1>
        <p className="mt-1 text-sm">It may have moved shelves.</p>
        <Link to="/shelf" className="btn-coral mt-4">See every toy</Link>
      </div>
    </main>
  );
}

// A fresh page (taste, saved) for every toy.
export default function ToyPage() {
  const { slug } = useParams();
  return <ToyPageInner key={slug} slug={slug} />;
}

function ToyPageInner({ slug }) {
  const toy = toys.find((t) => t.slug === slug);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(null);
  if (!toy) return <NotFound />;

  const c = creatorById[toy.creator];
  const ch = chapters.find((x) => x.id === toy.chapter);
  const shelf = shelfOf(toy);
  const soon = toy.flags.includes('soon');
  const { learn } = tasteFor(toy.slug);
  const more = toys.filter((t) => t.slug !== toy.slug && t.chapter === toy.chapter && !t.flags.includes('soon'))
    .sort((a, b) => (b.shelf === toy.shelf) - (a.shelf === toy.shelf) || b.plays - a.plays).slice(0, 5);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: toy.name, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    } catch { /* closed the share sheet */ }
  };

  return (
    <main className="mx-auto max-w-page px-4 pb-28 pt-3 sm:pb-10">
      <nav aria-label="Breadcrumb" className="no-scrollbar flex items-center gap-1 overflow-x-auto whitespace-nowrap text-[13px] font-semibold">
        <Link to="/shelf" className="underline decoration-2 underline-offset-2">Toy shelf</Link><ChevronRight size={14} />
        <Link to={`/shelf?cat=${ch.id}`} className="underline decoration-2 underline-offset-2">{ch.title}</Link><ChevronRight size={14} />
        <span className="text-ink/60">{shelf?.title}</span>
      </nav>

      {/* Hero */}
      <section className="toy-box relative mt-2 grid md:grid-cols-[1.25fr_1fr]">
        <CornerStickers flags={toy.flags} />
        <div className={`relative flex aspect-[27/10] items-center justify-center overflow-hidden rounded-t-[15px] border-b-3 border-ink bg-cream md:aspect-auto ${toy.cover ? 'md:min-h-[300px]' : 'md:min-h-[220px]'} md:rounded-l-[15px] md:rounded-tr-none md:border-b-0 md:border-r-3`}>
          {toy.cover
            ? <img src={toy.cover} alt="" className={`h-full w-full object-cover ${soon ? 'grayscale' : ''}`} />
            : <ToyArt name={toy.art} className="h-[65%] w-[65%]" />}
        </div>
        <div className="flex flex-col p-4 sm:p-6">
          <span className={`chip self-start ${bg(ch.color)}`}>{shelf?.title}</span>
          <h1 className="mt-2 font-display text-4xl leading-[0.95] tracking-wide sm:text-5xl">{toy.name}</h1>
          <Link to={`/creators/${c.id}`} className="mt-1 inline-flex items-center gap-1 self-start text-sm font-semibold underline decoration-2 underline-offset-2">
            by {c.name}{c.verified && <BadgeCheck size={15} strokeWidth={2.5} aria-label="Verified creator" />}
          </Link>
          {!soon && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <TimeChip m={toy.minutes} /><RateChip r={toy.rating} /><PlaysChip n={toy.plays} />
              {toy.flags.includes('sponsored') && <span className="chip">Sponsored</span>}
            </div>
          )}
          <p className="mt-3 text-[16px]">{toy.blurb}</p>
          <div className="mt-auto pt-4">
            {soon ? (
              <>
                <p className="text-sm font-semibold">This toy is still being built.</p>
                <Link to="/signin" className="btn-yellow mt-2"><Bell size={18} strokeWidth={2.5} />Tell me when it is ready</Link>
              </>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Link to={`/toy/${toy.slug}/play`} className="btn-coral w-full px-6 py-3 text-lg sm:w-auto"><Play size={20} strokeWidth={3} className="fill-ink" />Play now</Link>
                <button onClick={() => setSaved(!saved)} aria-pressed={saved} className={`btn flex-1 sm:flex-none ${saved ? 'bg-pink' : 'bg-paper'}`}>
                  <Heart size={17} strokeWidth={2.5} className={saved ? 'fill-ink' : ''} />{saved ? 'On my shelf' : 'Save'}
                </button>
                <button onClick={share} className="btn-white flex-1 sm:flex-none" aria-label="Share this toy"><Share2 size={17} strokeWidth={2.5} />{copied ? 'Link copied' : 'Share'}</button>
              </div>
            )}
            <p className="mt-3 text-xs text-ink/70">Free. No wallet needed. Coins are site points with no cash value.</p>
          </div>
        </div>
      </section>

      {/* Taste + what you learn */}
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        {!soon ? <Taste toy={toy} /> : (
          <section className="panel flex items-center gap-3 self-start">
            <Mascot name="duo_blocks" alt="" className="h-24 w-24 shrink-0" />
            <p className="text-sm">The quick taste opens when this toy is ready. Want a nudge? Tap <b>Tell me when it is ready</b>.</p>
          </section>
        )}
        <div className="flex flex-col gap-4">
          <section className="panel" aria-labelledby="learn-title">
            <h2 id="learn-title" className="panel-title">What you'll learn</h2>
            <ul className="mt-3 space-y-2">
              {learn.map((l) => (
                <li key={l} className="flex items-center gap-2 text-sm font-medium">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-mint"><Check size={14} strokeWidth={3} /></span>{l}
                </li>
              ))}
            </ul>
          </section>
          <QuizPanel toy={toy} />
        </div>
      </div>

      {/* Creator */}
      <section className="toy-box mt-5 flex flex-wrap items-center gap-3 p-4">
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-3 border-ink font-display text-xl ${bg(c.color)}`}>{c.sign}</span>
        <div className="mr-auto min-w-0">
          <p className="flex items-center gap-1 font-display text-xl leading-none tracking-wide">{c.name}{c.verified && <BadgeCheck size={17} strokeWidth={2.5} />}</p>
          <p className="text-sm">{c.tagline}</p>
          <p className="text-xs text-ink/60">{c.toys} toys · {fmtPlays(c.learners)} learners</p>
        </div>
        <Link to={`/creators/${c.id}`} className="btn-white">See their toys</Link>
      </section>

      {/* More like this */}
      {more.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-end justify-between gap-2">
            <h2 className="h-section">More like this</h2>
            <Link to={`/shelf?cat=${ch.id}`} className="text-sm font-semibold underline decoration-2 underline-offset-2">See all</Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5">
            {more.map((t) => <ToyTile key={t.slug} toy={t} onOpen={setOpen} />)}
          </div>
        </section>
      )}

      {/* Phone: Play button always in reach */}
      {!soon && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t-3 border-ink bg-cream/95 px-4 py-2.5 backdrop-blur sm:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{toy.name}</p>
            <p className="text-[11px] text-ink/60">{toy.minutes} min · Free</p>
          </div>
          <Link to={`/toy/${toy.slug}/play`} className="btn-coral px-5"><Play size={16} strokeWidth={3} className="fill-ink" />Play now</Link>
        </div>
      )}
      <ToyDrawer toy={open} onClose={() => setOpen(null)} />
    </main>
  );
}
