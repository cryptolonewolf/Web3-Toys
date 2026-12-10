import { asset } from '../asset.js';
// PLACEHOLDER numbers (ratings, plays). Toy names and categories follow the live web3.toys home page.
// chapter: learn, play or build. shelf: the smaller group inside it (see chapters below).
// art: which picture to draw (src/components/ToyArt.jsx). flags: new, hot, sponsored, soon.
export const chapters = [
  { id: 'learn', title: 'Learn', line: 'New to crypto? Start here. Five minutes each.', color: 'mint', icon: 'block',
    shelves: [{ id: 'beginners', title: 'For Beginners' }, { id: 'careers', title: 'Careers' }, { id: 'pros', title: 'For Pros' }] },
  { id: 'play', title: 'Play', line: 'Play first, learn by accident.', color: 'yellow', icon: 'gift',
    shelves: [{ id: 'games', title: 'Games' }] },
  { id: 'build', title: 'Build', line: 'Free, private tools and short courses for builders.', color: 'sky', icon: 'robot',
    shelves: [{ id: 'tools', title: 'Tools' }, { id: 'academy', title: 'Project Quests' }] },
];

const t = (slug, name, chapter, shelf, minutes, art, blurb, extra = {}) =>
  ({ slug, name, chapter, shelf, minutes, art, blurb, rating: 4.6, plays: 5000, creator: 'buildwithaki', flags: [], ...extra });

export const toys = [
  t('genesis-block', 'Genesis Block', 'learn', 'beginners', 5, 'block', "Crypto's whole story in five minutes.", { rating: 4.9, plays: 18400, flags: ['hot'] }),
  t('not-your-keys', 'Not Your Keys', 'learn', 'beginners', 6, 'key', 'Wallets, tokens and swaps, made simple.', { rating: 4.8, plays: 15100 }),
  t('dont-get-rekt', "Don't Get Rekt", 'learn', 'beginners', 5, 'shield', 'Simple habits that keep your money safe.', { rating: 4.8, plays: 14300 }),
  t('web3-hacks', 'Famous Web3 Hacks', 'learn', 'beginners', 5, 'treasure', 'What went wrong in big hacks, and the lesson from each.', { rating: 4.7, plays: 9900 }),
  t('stack-sats', 'Stack Sats', 'learn', 'careers', 5, 'piggy', 'Small, honest ways to start in crypto.', { rating: 4.6, plays: 8700 }),
  t('first-job', 'Land Your First Web3 Job', 'learn', 'careers', 5, 'rocket', 'Find, apply and stand out.', { flags: ['soon'] }),
  t('web3-roles', 'Roles in Web3, Explained', 'learn', 'careers', 5, 'robot', 'Every role in a web3 team.', { flags: ['soon'] }),
  t('hall-of-fame', 'Web3 Hall of Famers', 'learn', 'careers', 5, 'trophy', 'Meet the people who shaped web3.', { rating: 4.8, plays: 10100 }),
  t('raise-round', 'Raise Your First Round', 'learn', 'pros', 5, 'piggy', 'How a first raise really works.', { flags: ['soon'] }),
  t('tokenomics-basics', 'Tokenomics Basics', 'learn', 'pros', 5, 'top', 'Supply, unlocks and who holds what.', { flags: ['soon'] }),
  t('ways-to-moon', 'Ways to the Moon', 'learn', 'pros', 5, 'rocket', 'The paths projects take to launch.', { flags: ['soon'] }),
  t('spot-the-scam', 'Spot the Scam', 'play', 'games', 3, 'mask', 'Ten messages, some sneaky. Tap the fakes.', { rating: 4.9, plays: 22800, creator: 'safetysquad', flags: ['hot'] }),
  t('dead-projects', 'Fish the Dead Projects', 'play', 'games', 4, 'fish', 'Learn the signs of a project gone quiet.', { rating: 4.7, plays: 13900, creator: 'pixelpals' }),
  t('invest-100', 'What If You Invested $100', 'play', 'games', 3, 'piggy', 'Drop $100 in and travel back in time.', { rating: 4.6, plays: 16500 }),
  t('simulator', 'Launch a Token Simulator', 'play', 'games', 5, 'rocket', 'Launch a pretend token and see what happens.', { rating: 4.6, plays: 11700, flags: ['new'] }),
  t('token-split', 'Read the Token Split', 'play', 'games', 4, 'top', 'Spin the top and see who holds the supply.', { rating: 4.7, plays: 9300 }),
  t('tokenomics', 'Tokenomics Generator', 'build', 'tools', 5, 'top', 'Plan a token split you can explain.', { creator: 'toolshed' }),
  t('mcap-fdv', 'Market Cap and FDV', 'build', 'tools', 3, 'balloon', 'Why two numbers tell different stories.', { rating: 4.8, plays: 15200 }),
  t('launch-budget', 'Launch Budget Planner', 'build', 'tools', 5, 'treasure', 'See where launch money really goes.', { creator: 'toolshed' }),
  t('pitch-deck', 'Pitch Deck Builder', 'build', 'tools', 5, 'gift', 'Ten slides, one clear story.', { creator: 'hexhouse' }),
  t('cap-table', 'Cap Table and Dilution', 'build', 'tools', 5, 'blocks', 'Who owns what, round after round.', { creator: 'moonmakers' }),
  t('agreements', 'SAFT and Agreement Templates', 'build', 'tools', 5, 'key', 'Plain templates to start from.'),
  t('meme-kit', 'Meme Coin Launch Kit', 'build', 'tools', 5, 'megaphone', 'Name it, mascot it, make it stick.', { rating: 4.5, plays: 21000, creator: 'pixelpals', flags: ['new'] }),
  t('kol-scorecard', 'KOL Vetting Scorecard', 'build', 'tools', 3, 'robot', 'Check if the reach is real.', { creator: 'toolshed' }),
  t('airdrop-planner', 'Airdrop Campaign Planner', 'build', 'tools', 5, 'parachute', 'Plan a fair drop, dodge the bots.', { creator: 'questforge' }),
  t('links-checker', 'Official Links Checker', 'build', 'tools', 3, 'chain', 'Spot the fake link in a lineup.', { rating: 4.9, plays: 12800, creator: 'safetysquad' }),
  t('gas-converter', 'Gas and Unit Converter', 'build', 'tools', 3, 'car', 'Turn gwei into real-world money.', { creator: 'toolshed' }),
  t('launch-checklist', 'Launch Readiness Checklist', 'build', 'tools', 5, 'shield', 'Tick every box before launch day.', { creator: 'moonmakers' }),
  t('project-quests', 'Project Quests', 'build', 'academy', 10, 'trophy', 'Short sponsored courses about web3 projects.', { creator: 'questforge', flags: ['sponsored'] }),
];

export const fmtPlays = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : `${n}`);

// Cover pictures from the live site (public/covers/<slug>.webp). Toys not listed show their drawn icon.
const withCover = ['genesis-block', 'not-your-keys', 'dont-get-rekt', 'web3-hacks', 'stack-sats', 'web3-roles', 'hall-of-fame', 'spot-the-scam', 'dead-projects', 'invest-100', 'simulator', 'token-split', 'project-quests', 'tokenomics', 'mcap-fdv', 'launch-budget', 'pitch-deck', 'cap-table', 'agreements', 'meme-kit', 'kol-scorecard', 'airdrop-planner', 'links-checker', 'gas-converter', 'launch-checklist'];
toys.forEach((x) => { if (withCover.includes(x.slug)) x.cover = asset(`covers/${x.slug}.webp`); });
