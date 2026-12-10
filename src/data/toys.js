// PLACEHOLDER toys. Every number here is made up for the design.
// art: which cartoon picture to draw (see src/components/ToyArt.jsx).
// flags: new, hot, sponsored. creator: a creator id from creators.js.
export const toys = [
  { slug: 'genesis-block', name: 'Genesis Block', topic: 'basics', minutes: 5, rating: 4.9, plays: 18400, creator: 'buildwithaki', art: 'block', flags: ['hot'], blurb: 'Stack your very first block and watch a chain come to life.' },
  { slug: 'not-your-keys', name: 'Not Your Keys', topic: 'safety', minutes: 4, rating: 4.8, plays: 15100, creator: 'buildwithaki', art: 'key', flags: [], blurb: 'Guard a toy vault and learn why the key matters more than the box.' },
  { slug: 'spot-the-scam', name: 'Spot the Scam', topic: 'safety', minutes: 3, rating: 4.9, plays: 22800, creator: 'safetysquad', art: 'mask', flags: ['hot'], blurb: 'Ten messages, some sneaky. Tap the fakes before they tap you.' },
  { slug: 'mcap-fdv', name: 'Market Cap & FDV', topic: 'tokenomics', minutes: 5, rating: 4.8, plays: 15200, creator: 'buildwithaki', art: 'balloon', flags: [], blurb: 'Blow up two balloons and see why two numbers tell very different stories.' },
  { slug: 'token-cake', name: 'Slice the Token Cake', topic: 'tokenomics', minutes: 4, rating: 4.7, plays: 9300, creator: 'hexhouse', art: 'top', flags: ['new'], blurb: 'Cut the supply cake between team, players and the treasury.' },
  { slug: 'meme-kit', name: 'Meme Coin Launch Kit', topic: 'marketing', minutes: 5, rating: 4.5, plays: 21000, creator: 'pixelpals', art: 'megaphone', flags: ['new'], blurb: 'Name it, mascot it, and learn what makes a meme stick.' },
  { slug: 'launch-pad', name: 'Launch Pad Countdown', topic: 'launch', minutes: 5, rating: 4.6, plays: 11700, creator: 'moonmakers', art: 'rocket', flags: [], blurb: 'Tick every box on the pad before you press the big red button.' },
  { slug: 'links-checker', name: 'Official Links Checker', topic: 'safety', minutes: 3, rating: 4.9, plays: 12800, creator: 'safetysquad', art: 'chain', flags: [], blurb: 'Spot the fake from the real in a lineup of very convincing links.' },
  { slug: 'gas-station', name: 'Gas Station Race', topic: 'tools', minutes: 3, rating: 4.4, plays: 7600, creator: 'toolshed', art: 'car', flags: [], blurb: 'Race the car and see what each lap costs in gas.' },
  { slug: 'dead-fish', name: 'Fish the Dead Projects', topic: 'basics', minutes: 4, rating: 4.7, plays: 13900, creator: 'pixelpals', art: 'fish', flags: [], blurb: 'Cast your line and learn the signs of a project gone quiet.' },
  { slug: 'piggy-hundred', name: 'What If $100?', topic: 'basics', minutes: 3, rating: 4.6, plays: 16500, creator: 'minimarket', art: 'piggy', flags: [], blurb: 'Drop $100 in the piggy bank and travel back in time.' },
  { slug: 'airdrop-drop', name: 'Airdrop Catcher', topic: 'marketing', minutes: 4, rating: 4.3, plays: 6200, creator: 'questforge', art: 'parachute', flags: ['sponsored'], blurb: 'Catch the fair drops, dodge the farm bots.' },
  { slug: 'cap-table-blocks', name: 'Cap Table Blocks', topic: 'launch', minutes: 5, rating: 4.5, plays: 5400, creator: 'moonmakers', art: 'blocks', flags: ['new'], blurb: 'Stack who owns what, round after round.' },
  { slug: 'pitch-deck-dice', name: 'Pitch Deck Surprise', topic: 'launch', minutes: 4, rating: 4.4, plays: 4900, creator: 'hexhouse', art: 'gift', flags: [], blurb: 'Pop open a slide, nail the slide. Ten slides, one story.' },
  { slug: 'kol-robot', name: 'KOL Scorecard Bot', topic: 'marketing', minutes: 3, rating: 4.2, plays: 3800, creator: 'toolshed', art: 'robot', flags: [], blurb: 'Feed the robot a profile and see if the reach is real.' },
  { slug: 'hall-of-fame', name: 'Hall of Famers', topic: 'basics', minutes: 5, rating: 4.8, plays: 10100, creator: 'buildwithaki', art: 'trophy', flags: [], blurb: 'Meet the people who shaped web3, one trophy at a time.' },
  { slug: 'seed-safe', name: 'Seed Phrase Safe', topic: 'safety', minutes: 3, rating: 4.9, plays: 8800, creator: 'safetysquad', art: 'shield', flags: ['sponsored'], blurb: 'Where do twelve words live? Never in a chat box.' },
  { slug: 'budget-jar', name: 'Launch Budget Treasure', topic: 'tools', minutes: 5, rating: 4.3, plays: 4100, creator: 'toolshed', art: 'treasure', flags: [], blurb: 'Open the chest and see where launch money really goes.' },
];

export const toyOfTheDay = 'spot-the-scam';

export const tabs = [
  { id: 'trending', label: 'Trending' },
  { id: 'new', label: 'New' },
  { id: 'played', label: 'Most played' },
  { id: 'rated', label: 'Top rated' },
  { id: 'quick', label: 'Quick 3 minute' },
  { id: 'sponsored', label: 'Sponsored' },
];

export function sortToys(list, tab) {
  const l = [...list];
  if (tab === 'new') return l.filter((t) => t.flags.includes('new'));
  if (tab === 'played') return l.sort((a, b) => b.plays - a.plays);
  if (tab === 'rated') return l.sort((a, b) => b.rating - a.rating);
  if (tab === 'quick') return l.filter((t) => t.minutes <= 3);
  if (tab === 'sponsored') return l.filter((t) => t.flags.includes('sponsored'));
  return l.sort((a, b) => b.plays * b.rating - a.plays * a.rating);
}

export const fmtPlays = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : `${n}`);
