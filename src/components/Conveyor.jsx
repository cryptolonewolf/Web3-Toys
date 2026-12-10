import { Award, Flame, Package, Star, BadgeCheck, Store, ShieldCheck, Gift } from 'lucide-react';
import { activity } from '../data/activity.js';

export const activityIcon = { cert: Award, flame: Flame, box: Package, star: Star, badge: BadgeCheck, shop: Store, shield: ShieldCheck, chest: Gift };

// A slow conveyor belt of friendly messages. It pauses when you point at it.
export default function Conveyor() {
  const items = [...activity, ...activity];
  return (
    <div className="group overflow-hidden border-b-3 border-ink bg-yellow" aria-label="What players are doing">
      <div className="flex w-max animate-conveyor gap-6 py-1.5 group-hover:[animation-play-state:paused]">
        {items.map((a, i) => {
          const Ic = activityIcon[a.icon];
          return (
            <span key={i} className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium" aria-hidden={i >= activity.length}>
              <Ic size={15} strokeWidth={2.5} />
              <b className="font-semibold">{a.who}</b> {a.what} {a.toy && <b className="font-semibold">{a.toy}</b>}
              <span className="ml-3 text-ink/40">✦</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
