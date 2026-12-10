import { Link } from 'react-router-dom';
import { BadgeCheck, Crown } from 'lucide-react';
import { activity } from '../data/activity.js';
import { learners } from '../data/learners.js';
import { creators } from '../data/creators.js';
import { fmtPlays } from '../data/toys.js';
import { activityIcon } from './Conveyor.jsx';
import { bg } from './Stickers.jsx';
import Mascot from './Mascot.jsx';

const Head = ({ children, to, link = 'See all' }) => (
  <div className="mb-2 flex items-center justify-between">
    <p className="panel-title">{children}</p>
    {to && <Link to={to} className="text-xs font-semibold underline decoration-2 underline-offset-2">{link}</Link>}
  </div>
);

function Live() {
  return (
    <div className="panel">
      <Head to="/leaderboard"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border-2 border-ink bg-coral align-middle" />Live in the shop</Head>
      <ul className="space-y-1.5">
        {activity.slice(0, 4).map((a, i) => {
          const Ic = activityIcon[a.icon];
          return (
            <li key={i} className="flex items-start gap-2 text-[12.5px] leading-snug">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-yellow"><Ic size={12} strokeWidth={2.5} /></span>
              <span><b className="font-semibold">{a.who}</b> {a.what} {a.toy && <b className="font-semibold">{a.toy}</b>} <span className="text-ink/50">· {a.ago}</span></span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Podium() {
  const [a, b, c] = learners;
  const step = (p, h, place, color) => (
    <div className="flex flex-1 flex-col items-center">
      <span className={`grid h-9 w-9 place-items-center rounded-full border-3 border-ink font-display text-sm ${bg(p.color)}`}>{p.name[0]}</span>
      <span className="mt-0.5 text-[11px] font-semibold">{p.name}</span>
      <div className={`mt-1 flex w-full items-start justify-center rounded-t-lg border-3 border-b-0 border-ink pt-1 font-display text-lg ${color}`} style={{ height: h }}>{place}</div>
    </div>
  );
  return (
    <div className="panel">
      <Head to="/leaderboard">Top learners</Head>
      <div className="relative flex items-end gap-1.5 border-b-3 border-ink px-1">
        <Crown size={18} strokeWidth={2.5} className="absolute left-1/2 top-[-6px] -translate-x-1/2 fill-yellow" />
        {step(b, 38, 2, 'bg-sky')}{step(a, 54, 1, 'bg-yellow')}{step(c, 26, 3, 'bg-pink')}
      </div>
      <p className="mt-1.5 text-center text-[11px] font-medium">This week, by toys finished</p>
    </div>
  );
}

function TopCreators() {
  return (
    <div className="panel">
      <Head to="/creators">Top creators</Head>
      <ul className="space-y-1.5">
        {creators.slice(0, 4).map((c, i) => (
          <li key={c.id}>
            <Link to={`/creators/${c.id}`} className="flex items-center gap-2 rounded-lg p-0.5 hover:bg-cream">
              <span className="w-3 text-xs font-bold">{i + 1}</span>
              <span className={`grid h-7 w-7 place-items-center rounded-md border-2 border-ink font-display text-[11px] ${bg(c.color)}`}>{c.sign}</span>
              <span className="flex-1 truncate text-[13px] font-semibold">{c.name}{c.verified && <BadgeCheck size={13} strokeWidth={2.5} className="ml-0.5 inline fill-sky align-[-2px]" />}</span>
              <span className="text-[11px] font-medium">{fmtPlays(c.learners)} learners</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A sweet jar of marbles: each marble is a filled Founding Ambassador spot.
export function AmbassadorJar({ left = 37, total = 100 }) {
  const filled = total - left;
  const cols = ['#ff8fc7', '#6ec6ff', '#ffd93d', '#7ddc8a', '#b9a2ff', '#ff9f43'];
  const marbles = [];
  for (let i = 0; i < filled; i++) {
    const row = Math.floor(i / 9), col = i % 9;
    marbles.push(<circle key={i} cx={17 + col * 7.4 + (row % 2) * 3.5} cy={104 - row * 6.6} r="3.3" fill={cols[i % 6]} stroke="#1f1b2e" strokeWidth="1.2" />);
  }
  return (
    <div className="panel">
      <Head to="/ambassadors" link="Join">Founding Ambassadors</Head>
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 96 116" className="h-[92px] w-[78px] shrink-0" role="img" aria-label={`${filled} of ${total} spots taken`}>
          <rect x="22" y="4" width="52" height="12" rx="4" fill="#ff6b6b" stroke="#1f1b2e" strokeWidth="3" />
          <path d="M14 26c0-6 4-10 10-10h48c6 0 10 4 10 10v76c0 6-4 10-10 10H24c-6 0-10-4-10-10Z" fill="#e6f6ff" stroke="#1f1b2e" strokeWidth="3" />
          {marbles}
          <path d="M22 30v30" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div>
          <p className="font-display text-3xl leading-none">{left}</p>
          <p className="text-[12px] font-semibold leading-tight">of {total} spots left</p>
          <Link to="/ambassadors" className="btn-yellow mt-2 px-3 py-1 text-xs">Grab a spot</Link>
        </div>
      </div>
    </div>
  );
}

function ClaimCard() {
  return (
    <div className="panel relative overflow-hidden bg-coral">
      <p className="panel-title max-w-[60%]">Claim your page</p>
      <p className="mt-1 max-w-[60%] text-[12.5px] font-medium leading-snug">Your own shop at web3.toys/you. Free.</p>
      <Link to="/claim" className="btn-yellow mt-2 px-3 py-1 text-xs">Claim my page</Link>
      <Mascot name="bear_toy" alt="Barry carrying a present" color="#6ec6ff" className="absolute -bottom-2 right-0 h-[104px] w-[90px]" />
    </div>
  );
}

export default function SidePanels() {
  const cls = 'w-[260px] shrink-0 snap-start lg:w-auto';
  return (
    <aside className="no-scrollbar -mx-4 flex min-w-0 snap-x gap-3 overflow-x-auto px-4 pb-2 lg:sticky lg:top-[72px] lg:mx-0 lg:max-h-[calc(100vh-84px)] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:px-0 lg:pb-1 lg:pr-1" aria-label="Shop panels">
      <div className={cls}><Live /></div>
      <div className={cls}><Podium /></div>
      <div className={cls}><TopCreators /></div>
      <div className={cls}><AmbassadorJar /></div>
      <div className={cls}><ClaimCard /></div>
    </aside>
  );
}
