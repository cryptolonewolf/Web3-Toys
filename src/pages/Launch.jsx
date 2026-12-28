import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Award, Ban, FileText, Hammer, ShieldCheck, UserCheck, Check, ArrowRight } from 'lucide-react';
import { asset } from '../asset.js';
import Mascot from '../components/Mascot.jsx';
import Modal from '../components/Modal.jsx';
import { ladder } from '../data/earn.js';

const promises = [
  [UserCheck, '1 confirmed player = 1 verified user', 'You pay only for people who finish your toy and pass the quiz.'],
  [Award, 'Certificates show who is ready', 'Every player gets a level, so you can see how well they know your product.'],
  [Ban, 'No bots, no airdrop farmers', 'Players earn no tokens and no cash. There is nothing to farm, so only curious people play.'],
];

const steps = [
  [FileText, 'Send a brief', 'Tell us what players should learn.'],
  [Hammer, 'A creator builds it', 'A vetted creator turns it into a 5 minute toy.'],
  [ShieldCheck, 'Barry checks it', 'Our safety check before it goes live.'],
  [BadgeCheck, 'Pay per verified player', 'Only finished, passed players count.'],
];

const checks = [
  'One account per person',
  'Played the whole toy, not skipped through',
  'Questions in a new order every time',
  'Passed the quiz',
];

function BriefForm({ onClose }) {
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <div className="text-center">
        <Mascot name="bull_wave" alt="" className="mx-auto h-28 w-28" />
        <p className="mt-2 font-display text-2xl tracking-wide">Brief received!</p>
        <p className="mt-1 text-sm">This is a preview, so nothing was sent. In the real version we reply within two working days.</p>
        <button className="btn-coral mt-4" onClick={onClose}>Done</button>
      </div>
    );
  }
  const field = 'mt-1 w-full rounded-xl border-3 border-ink bg-paper px-3 py-2 text-sm';
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
      <p className="font-display text-2xl tracking-wide">Start a toy brief</p>
      <p className="text-sm">Four quick answers. No payment yet.</p>
      <label className="mt-3 block text-sm font-semibold">Project name<input required className={field} placeholder="e.g. SwapLane" /></label>
      <label className="mt-3 block text-sm font-semibold">What should players learn?<textarea required rows="2" className={field} placeholder="e.g. how to make their first swap safely" /></label>
      <label className="mt-3 block text-sm font-semibold">Who is it for?
        <select className={field}><option>People new to crypto</option><option>People who already use wallets</option><option>Builders and developers</option></select>
      </label>
      <label className="mt-3 block text-sm font-semibold">Players you hope to reach
        <select className={field}><option>Not sure yet</option><option>Up to 1,000</option><option>1,000 to 10,000</option><option>More than 10,000</option></select>
      </label>
      <button className="btn-coral mt-4 w-full">Send brief <ArrowRight size={16} strokeWidth={3} /></button>
    </form>
  );
}

export default function Launch() {
  const [brief, setBrief] = useState(false);
  return (
    <main className="mx-auto max-w-page px-4 pb-10 pt-4">
      {/* Hero */}
      <section className="toy-box grid overflow-hidden md:grid-cols-[1.2fr_1fr]">
        <div className="p-5 sm:p-7">
          <span className="chip">For projects, apps and companies</span>
          <h1 className="mt-3 font-display text-4xl leading-[0.95] tracking-wide sm:text-5xl">Turn your project into a toy.</h1>
          <p className="mt-2 font-display text-2xl tracking-wide text-coral sm:text-3xl">Get real players, not bots.</p>
          <p className="mt-3 max-w-md text-[15px]">People play a 5 minute toy about your product, pass a quiz and earn a certificate. You pay only for verified players.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-coral" onClick={() => setBrief(true)}>Start a toy brief</button>
            <a href="#how" className="btn-white">How it works</a>
          </div>
        </div>
        <div className="grid place-items-center border-t-3 border-ink bg-cream md:border-l-3 md:border-t-0">
          <img src={asset('covers/launch.webp')} alt="Launch your own toy, with Bully and Barry" className="w-full" />
        </div>
      </section>

      {/* Three promises */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {promises.map(([Icon, t, d]) => (
          <div key={t} className="toy-box p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl border-3 border-ink bg-yellow"><Icon size={20} strokeWidth={2.5} /></span>
            <p className="mt-2 font-display text-xl leading-none tracking-wide">{t}</p>
            <p className="mt-1 text-sm">{d}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section id="how" className="mt-8 scroll-mt-20">
        <h2 className="h-section">How it works</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([Icon, t, d], i) => (
            <li key={t} className="toy-box flex items-start gap-3 p-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-3 border-ink bg-paper font-display">{i + 1}</span>
              <div>
                <p className="flex items-center gap-1.5 font-semibold"><Icon size={16} strokeWidth={2.5} />{t}</p>
                <p className="text-sm">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Verified + ladder */}
      <section className="mt-8 grid gap-3 lg:grid-cols-2">
        <div className="panel">
          <p className="panel-title">What counts as a verified player</p>
          <ul className="mt-3 space-y-2">
            {checks.map((c) => (
              <li key={c} className="flex items-center gap-2 text-sm font-medium">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-mint"><Check size={14} strokeWidth={3} /></span>{c}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs">We work hard to keep bots out, and we only bill for players who pass every check.</p>
        </div>
        <div className="panel">
          <p className="panel-title">Certificate levels</p>
          <div className="mt-3 space-y-2">
            {ladder.map(([n, d, c], i) => (
              <div key={n} className="flex items-center gap-3">
                <span className={`w-24 shrink-0 rounded-chip border-3 border-ink py-1 text-center font-display tracking-wide ${c}`} style={{ marginLeft: i * 12 }}>{n}</span>
                <p className="text-sm">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs">Players choose whether to share their certificate with your project.</p>
        </div>
      </section>

      {/* Two doors */}
      <section className="mt-8 grid gap-3 md:grid-cols-2">
        <div className="toy-box relative overflow-hidden p-5 pr-28">
          <p className="font-display text-2xl tracking-wide">I run a project</p>
          <p className="mt-1 text-sm">Price per verified player is agreed with you before anything goes live. You pay upfront, and the money is held until you approve the toy.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-coral" onClick={() => setBrief(true)}>Start a toy brief</button>
            <Link to="/contact" className="btn-white">Talk to us</Link>
          </div>
          <Mascot name="bear_toy" alt="" className="absolute -bottom-1 right-1 h-28 w-24" />
        </div>
        <div className="toy-box relative overflow-hidden p-5 pr-28">
          <p className="font-display text-2xl tracking-wide">I make toys</p>
          <p className="mt-1 text-sm">Pick up a project's brief, build the toy and get paid. Earn a bonus for every verified player too. Players never pay to play.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/dashboard?tab=earn" className="btn-yellow">See open bounties</Link>
            <Link to="/claim" className="btn-white">Claim my page</Link>
          </div>
          <Mascot name="bull_trophy" alt="" className="absolute -bottom-1 right-1 h-28 w-24" />
        </div>
      </section>

      <Modal open={brief} onClose={() => setBrief(false)} title="Start a toy brief">
        <BriefForm onClose={() => setBrief(false)} />
      </Modal>
    </main>
  );
}
