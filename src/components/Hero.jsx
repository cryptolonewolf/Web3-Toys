import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Check } from 'lucide-react';
import Mascot from './Mascot.jsx';
import Modal from './Modal.jsx';
import ToyArt from './ToyArt.jsx';

// Slim hero: the title, the mascots and the daily quest, side by side on desktop.
export function Hero() {
  return (
    <section className="toy-box dots relative flex min-h-[66px] items-center overflow-hidden bg-sky/90 px-3 py-2 sm:px-4 sm:min-h-[132px] sm:px-6">
      <div className="relative z-10 max-w-[64%] sm:max-w-[58%]">
        <h1 className="font-display text-[25px] leading-[0.95] whitespace-nowrap tracking-wide sm:text-5xl">
          Pick a toy. <span className="text-yellow [-webkit-text-stroke:2px_#1f1b2e] [paint-order:stroke_fill] sm:[-webkit-text-stroke:3px_#1f1b2e]">Play!</span>
        </h1>
        <p className="mt-1 text-[12px] font-medium leading-tight sm:text-base"><span className="sm:hidden">5 minute toys. Quiz, certificate, no wallet.</span><span className="hidden sm:inline">Five minute web3 toys. A quiz, a certificate, and no wallet needed.</span></p>
      </div>
      <Mascot name="duo_hero" alt="Bully the bull and Barry the bear" color="#ffd93d" className="absolute -bottom-3 right-1 h-[78px] w-[84px] sm:right-4 sm:h-[160px] sm:w-[160px]" />
      <span className="absolute right-[120px] top-2 hidden rotate-3 rounded-toy border-2 border-ink bg-paper px-2 py-1 text-xs font-semibold shadow-small md:block">No seed phrases. Just toys!</span>
    </section>
  );
}

const quests = ['Play any toy', 'Pass a quiz', 'Try a Safety toy'];

export function DailyQuest() {
  const [open, setOpen] = useState(false);
  const done = 1;
  return (
    <section className="toy-box flex items-center gap-2 bg-paper px-2 py-1.5 sm:gap-3 sm:px-3 sm:py-3">
      <button onClick={() => setOpen(true)} className="relative shrink-0" aria-label="Open the daily treasure chest">
        <ToyArt name="treasure" className="h-10 w-10 sm:h-16 sm:w-16" />
        <span className="absolute -right-1 -top-1 rounded-full border-2 border-ink bg-coral px-1.5 text-[10px] font-bold">{done}/3</span>
      </button>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[15px] leading-none tracking-wide sm:text-lg">Daily quest</p>
        <ul className="no-scrollbar mt-1 flex gap-1 overflow-x-auto sm:flex-wrap">
          {quests.map((q, i) => (
            <li key={q} className={`chip shrink-0 ${i < done ? 'bg-mint' : ''}`}>{i < done && <Check size={11} strokeWidth={3} />}{q}</li>
          ))}
        </ul>
      </div>
      <button onClick={() => setOpen(true)} className="btn-yellow hidden px-3 py-1.5 text-sm sm:inline-flex"><Gift size={16} strokeWidth={2.5} />Chest</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Daily treasure chest">
        <ToyArt name="treasure" className="mx-auto h-28 w-28" />
        <p className="text-center font-display text-2xl">Daily treasure chest</p>
        <p className="mt-2 text-center text-sm">Finish all three quests today to open it: 50 coins and a streak shield inside. Coins are just for fun and have no cash value.</p>
        <ul className="mt-3 space-y-1.5">
          {quests.map((q, i) => (
            <li key={q} className={`flex items-center gap-2 rounded-toy border-3 border-ink px-3 py-1.5 text-sm font-semibold ${i < done ? 'bg-mint' : 'bg-paper'}`}>
              <span className="grid h-5 w-5 place-items-center rounded-full border-2 border-ink bg-paper">{i < done && <Check size={12} strokeWidth={3} />}</span>{q}
            </li>
          ))}
        </ul>
        <Link to="/shelf" onClick={() => setOpen(false)} className="btn-coral mt-4 w-full">Find a toy to play</Link>
      </Modal>
    </section>
  );
}
