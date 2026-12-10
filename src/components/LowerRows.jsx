import { asset } from '../asset.js';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ChevronDown, Megaphone, FlaskConical, Crown, Award } from 'lucide-react';
import { creators } from '../data/creators.js';
import { paths } from '../data/paths.js';
import { toys, fmtPlays } from '../data/toys.js';
import { faqs } from '../data/activity.js';
import Mascot from './Mascot.jsx';
import ToyArt from './ToyArt.jsx';

const Row = ({ title, to, link, children, id }) => (
  <section className="mt-8" id={id}>
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="h-section">{title}</h2>
      {to && <Link to={to} className="text-sm font-semibold underline decoration-2 underline-offset-2">{link}</Link>}
    </div>
    {children}
  </section>
);

export function HowItWorks() {
  const steps = [
    ['1', 'Pick a toy', 'Five minutes, no wallet, no sign-up to start.', 'bull_wave', 'bg-paper'],
    ['2', 'Play and quiz', 'Push the buttons, then answer a few quick questions.', 'bear_megaphone', 'bg-paper'],
    ['3', 'Get your certificate', 'Share it, collect them, climb the leaderboard.', 'bull_trophy', 'bg-paper'],
  ];
  return (
    <Row title="How it works">
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map(([n, t, d, m, c]) => (
          <div key={n} className={`toy-box relative flex min-h-[112px] items-center overflow-hidden p-3 pr-24 ${c}`}>
            <span className="mr-3 grid h-10 w-10 shrink-0 place-items-center rounded-full border-3 border-ink bg-paper font-display text-xl">{n}</span>
            <div><p className="font-display text-xl leading-none tracking-wide">{t}</p><p className="mt-1 text-sm font-medium">{d}</p></div>
            <Mascot name={m} alt="" className="absolute -bottom-2 right-1 h-[104px] w-[88px]" />
          </div>
        ))}
      </div>
    </Row>
  );
}

export function ShopFronts() {
  return (
    <Row title="Creator shops on the street" to="/creators" link="All creators">
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 pt-1">
        {creators.map((c) => (
          <Link key={c.id} to={`/creators/${c.id}`} className="toy-tile toy-box w-[168px] shrink-0 snap-start overflow-hidden">
            <div className="h-5 border-b-3 border-ink" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#1f1b2e 0 2px,#fff8e1 2px 14px)' }} />
            <div className="flex items-center gap-2 border-b-3 border-ink px-2 py-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border-3 border-ink bg-cream font-display text-sm">{c.sign}</span>
              <span className="min-w-0 text-[13px] font-semibold leading-tight">{c.name}{c.verified && <BadgeCheck size={13} strokeWidth={2.5} className="ml-0.5 inline align-[-2px]" />}</span>
            </div>
            <div className="px-2 py-1.5">
              <p className="truncate text-xs">{c.tagline}</p>
              <p className="mt-1 text-[11px] font-semibold">{c.toys} toys · {fmtPlays(c.learners)} learners</p>
            </div>
          </Link>
        ))}
      </div>
    </Row>
  );
}

export function PathsRow() {
  const bySlug = Object.fromEntries(toys.map((t) => [t.slug, t]));
  return (
    <Row title="Learning paths" to="/paths" link="All paths">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {paths.map((p) => (
          <Link key={p.id} to={`/paths/${p.id}`} className="toy-tile toy-box p-3">
            <p className="font-display text-lg leading-none tracking-wide">{p.name}</p>
            <div className="mt-2 flex items-center">
              {p.toys.map((s, i) => (
                <span key={s} className="flex items-center">
                  {i > 0 && <span className="h-[3px] w-2 bg-ink" />}
                  <span className="grid h-10 w-10 place-items-center rounded-lg border-3 border-ink bg-cream"><ToyArt name={bySlug[s].art} className="h-7 w-7" /></span>
                </span>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs font-semibold"><Award size={13} strokeWidth={2.5} />{p.toys.length} toys · {p.minutes} min · {p.badge} badge</p>
          </Link>
        ))}
      </div>
    </Row>
  );
}

export function JoinTiles() {
  const tiles = [
    ['/sponsor', 'Sponsor a toy', 'Put your project next to a toy that fits it. Always labelled Sponsored.', Megaphone, 'bg-paper', 'bear_megaphone', asset('covers/sponsor.webp')],
    ['/testers', 'Become a tester', 'Try new toys and products before launch and tell us what broke.', FlaskConical, 'bg-paper', 'bear_toy', asset('covers/testers.webp')],
    ['/ambassadors', 'Founding Ambassador', 'Help us grow the shop. 37 of 100 spots left.', Crown, 'bg-paper', 'bull_trophy'],
  ];
  return (
    <Row title="Join the shop">
      <div className="grid gap-3 sm:grid-cols-3">
        {tiles.map(([to, t, d, Ic, c, m, cover]) => (
          <Link key={to} to={to} className={`toy-tile toy-box relative min-h-[118px] overflow-hidden ${c}`}>
            {cover && <img src={cover} alt="" loading="lazy" className="aspect-[27/10] w-full border-b-3 border-ink object-cover" />}
            <div className={cover ? 'p-3' : 'p-3 pr-24'}>
            <span className="grid h-9 w-9 place-items-center rounded-full border-3 border-ink bg-paper"><Ic size={18} strokeWidth={2.5} /></span>
            <p className="mt-1.5 font-display text-xl leading-none tracking-wide">{t}</p>
            <p className="mt-1 text-sm font-medium">{d}</p>
            </div>
            {!cover && <Mascot name={m} alt="" className="absolute -bottom-2 -right-1 h-[100px] w-[86px]" />}
          </Link>
        ))}
      </div>
    </Row>
  );
}

export function ProStrip() {
  return (
    <section className="toy-box mt-8 flex flex-col items-start gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <span className="rounded-md border-2 border-ink bg-yellow px-2 py-0.5 font-display text-sm tracking-wide shadow-small">PRO</span>
      <p className="flex-1 font-semibold">Play every new toy first, keep unlimited certificates, and get a gold shelf. <span className="font-normal">$4.99 a month.</span></p>
      <Link to="/pricing" className="btn-yellow">See Pro</Link>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <Row title="Quick questions" to="/faq" link="All questions">
      <div className="grid gap-2 md:grid-cols-2">
        {faqs.map((f, i) => (
          <div key={f.q} className="toy-box bg-paper">
            <button className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {f.q}<ChevronDown size={18} strokeWidth={3} className={`shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
            {open === i && <p className="px-3 pb-3 text-sm">{f.a}</p>}
          </div>
        ))}
      </div>
    </Row>
  );
}

export function Footer() {
  const cols = [
    ['Play', [['/shelf', 'Toy shelf'], ['/paths', 'Learning paths'], ['/leaderboard', 'Leaderboard'], ['/search', 'Search']]],
    ['Make', [['/claim', 'Claim my page'], ['/launch', 'Launch a toy'], ['/dashboard', 'Creator dashboard'], ['/pricing', 'Pricing']]],
    ['Join', [['/sponsor', 'Sponsor a toy'], ['/testers', 'Become a tester'], ['/ambassadors', 'Founding Ambassadors'], ['/creators', 'Creators']]],
    ['Help', [['/about', 'About'], ['/faq', 'FAQ'], ['/safety', 'Safety promise'], ['/contact', 'Contact']]],
  ];
  return (
    <footer className="mt-10 border-t-3 border-ink bg-ink text-cream">
      <div className="mx-auto grid max-w-page gap-6 px-4 py-8 sm:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <div className="flex items-center gap-2"><img src={asset('logo.png')} alt="" className="h-9 w-9" /><span className="font-display text-xl tracking-wide">web3<span className="text-coral">.</span>toys</span></div>
          <p className="mt-2 max-w-xs text-sm text-cream/80">A toy shop and arcade for learning web3. Nothing here is financial advice. Coins and XP have no cash value.</p>
        </div>
        {cols.map(([t, links]) => (
          <div key={t}>
            <p className="font-display tracking-wide text-yellow">{t}</p>
            <ul className="mt-2 space-y-1 text-sm">{links.map(([to, l]) => <li key={to}><Link to={to} className="hover:underline">{l}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-page flex-wrap gap-x-4 gap-y-1 border-t border-cream/20 px-4 py-3 text-xs text-cream/70">
        <span>© web3.toys</span><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/sitemap">Sitemap</Link>
      </div>
    </footer>
  );
}
