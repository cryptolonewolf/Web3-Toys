import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Coins, Gift, Users, Lock, Wallet, CheckCircle2, IdCard, Info, Plus } from 'lucide-react';
import { asset } from '../asset.js';
import Modal from '../components/Modal.jsx';
import { bounties, myToys, earnings, payouts } from '../data/earn.js';

const tabs = [['overview', 'Overview'], ['toys', 'My toys'], ['earn', 'Earn']];
const usd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 })}`;

function Sample() {
  return <span className="chip bg-cream">Sample numbers</span>;
}

function Overview() {
  const verified = myToys.reduce((s, t) => s + t.verified, 0);
  const stats = [['Verified players', verified.toLocaleString()], ['Toys live', myToys.filter((t) => t.status === 'Live').length], ['Ready to pay out', usd(earnings.available)]];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {stats.map(([l, v]) => (
        <div key={l} className="toy-box p-4">
          <p className="text-sm font-semibold">{l}</p>
          <p className="mt-1 font-display text-3xl tracking-wide">{v}</p>
        </div>
      ))}
    </div>
  );
}

function MyToys() {
  return (
    <div className="space-y-3">
      {myToys.map((t) => (
        <div key={t.slug} className="toy-box flex items-center gap-3 overflow-hidden p-2 pr-3">
          <img src={asset(`covers/${t.slug}.webp`)} alt="" className="h-14 w-24 shrink-0 rounded-xl border-3 border-ink object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{t.name}</p>
            <p className="text-xs">{t.verified.toLocaleString()} verified players{t.sponsor && ` · Sponsored by ${t.sponsor}`}</p>
          </div>
          <span className={`chip ${t.status === 'Live' ? 'bg-mint' : 'bg-yellow'}`}>{t.status}</span>
        </div>
      ))}
      <Link to="/launch" className="toy-box flex items-center justify-center gap-2 border-dashed p-4 font-semibold"><Plus size={18} strokeWidth={3} />Build a new toy</Link>
    </div>
  );
}

function Earn() {
  const [pick, setPick] = useState(null);
  const [taken, setTaken] = useState({});
  const ways = [
    [Coins, 'Bounties', earnings.bounties, 'Paid by projects when they approve your toy.'],
    [Users, 'Play bonus', earnings.playBonus, 'A share for every verified player on sponsored toys.'],
    [Gift, 'Pro pool', earnings.proPool, 'Part of Pro income, shared by play time on free toys.'],
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {ways.map(([Icon, t, v, d]) => (
          <div key={t} className="toy-box p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold"><Icon size={18} strokeWidth={2.5} />{t}</span>
              <span className="text-xs font-semibold">this month</span>
            </div>
            <p className="mt-1 font-display text-3xl tracking-wide">{usd(v)}</p>
            <p className="text-sm">{d}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between gap-2">
          <h2 className="h-section">Open bounties</h2>
          <span className="text-xs font-semibold">Projects are vetted before they post</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {bounties.map((b) => (
            <button key={b.id} onClick={() => setPick(b)} className="toy-tile toy-box overflow-hidden text-left">
              <img src={asset(`covers/${b.cover}.webp`)} alt="" className="aspect-[27/10] w-full border-b-3 border-ink object-cover" />
              <div className="p-3">
                <p className="text-xs font-bold uppercase tracking-wide">{b.project}</p>
                <p className="font-semibold leading-tight">{b.what}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="chip bg-yellow">{usd(b.budget)} bounty</span>
                  <span className="chip">+{usd(b.perPlayer)} per verified player</span>
                  {taken[b.id] && <span className="chip bg-mint">Picked up</span>}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel min-w-0">
          <p className="panel-title">Payouts</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[['On hold', earnings.held, Lock], ['Ready', earnings.available, Wallet], ['Paid so far', earnings.paid, CheckCircle2]].map(([l, v, Icon]) => (
              <div key={l} className="rounded-xl border-3 border-ink bg-cream p-2">
                <Icon size={16} strokeWidth={2.5} className="mx-auto" />
                <p className="font-display text-xl tracking-wide">{usd(v)}</p>
                <p className="text-[11px] font-semibold">{l}</p>
              </div>
            ))}
          </div>
          <ul className="mt-3 divide-y-2 divide-ink/10">
            {payouts.map((p) => (
              <li key={p.what} className="flex items-center gap-2 py-2 text-sm sm:gap-3">
                <span className="w-12 shrink-0 text-xs font-semibold">{p.when}</span>
                <span className="min-w-0 flex-1 truncate">{p.what}</span>
                <span className="font-semibold">{usd(p.amount)}</span>
                <span className={`chip ${p.state === 'Paid' ? 'bg-mint' : 'bg-paper'}`}>{p.state}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <div className="panel">
            <p className="flex items-center gap-2 font-semibold"><IdCard size={18} strokeWidth={2.5} />Confirm your ID</p>
            <p className="mt-1 text-sm">Needed once, before your first payout. Money goes to your bank account.</p>
            <Link to="/settings" className="btn-coral mt-3">Confirm ID</Link>
          </div>
          <div className="panel">
            <p className="flex items-center gap-2 font-semibold"><Info size={18} strokeWidth={2.5} />How we keep it safe</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              <li>Fixed prices. Nothing to trade.</li>
              <li>Projects pay upfront. We hold it until they approve.</li>
              <li>Bonus money is held 14 days before payout.</li>
              <li>Players are never paid, so there is nothing to farm.</li>
            </ul>
          </div>
        </div>
      </section>

      <Modal open={!!pick} onClose={() => setPick(null)} title="Bounty brief">
        {pick && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">{pick.project}</p>
            <p className="pr-10 font-display text-2xl leading-tight tracking-wide">{pick.what}</p>
            <div className="mt-3 space-y-1 text-sm">
              <p><b>Bounty:</b> {usd(pick.budget)}, paid when the project approves</p>
              <p><b>Play bonus:</b> {usd(pick.perPlayer)} per verified player</p>
              <p><b>Players should reach:</b> {pick.level} level</p>
              <p><b>Build it within:</b> {pick.due}</p>
            </div>
            <p className="mt-3 rounded-xl border-2 border-ink bg-paper p-2 text-xs">Barry runs a safety check before the toy goes live. Toys must never ask players for money or keys.</p>
            {taken[pick.id]
              ? <p className="mt-4 font-semibold">You picked this up. It is in My toys once you start building.</p>
              : <button className="btn-coral mt-4 w-full" onClick={() => setTaken({ ...taken, [pick.id]: true })}>Pick up this bounty</button>}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview';
  return (
    <main className="mx-auto max-w-page px-4 pb-10 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Creator dashboard</p>
          <h1 className="font-display text-4xl leading-none tracking-wide">BuildWithAki</h1>
        </div>
        <Sample />
      </div>
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams(k === 'overview' ? {} : { tab: k })}
            className={`btn ${tab === k ? 'bg-yellow' : 'bg-paper shadow-none'}`}>{l}</button>
        ))}
      </div>
      <div className="mt-5">
        {tab === 'overview' && <Overview />}
        {tab === 'toys' && <MyToys />}
        {tab === 'earn' && <Earn />}
      </div>
    </main>
  );
}
