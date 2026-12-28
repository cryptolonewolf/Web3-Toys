// PLACEHOLDER creator money data. Every name and amount here is made up for the
// design preview. No real prices are set yet.
export const bounties = [
  { id: 'b1', project: 'SwapLane', what: 'How a token swap works, step by step', budget: 400, perPlayer: 0.2, due: '14 days', level: 'Ready', cover: 'simulator' },
  { id: 'b2', project: 'NestWallet', what: 'Back up your wallet the safe way', budget: 300, perPlayer: 0.15, due: '10 days', level: 'Explorer', cover: 'not-your-keys' },
  { id: 'b3', project: 'Orbit Bridge', what: 'Moving coins between chains without panic', budget: 550, perPlayer: 0.25, due: '21 days', level: 'Pro', cover: 'gas-converter' },
  { id: 'b4', project: 'LendLoop', what: 'What a loan health score means', budget: 350, perPlayer: 0.2, due: '14 days', level: 'Ready', cover: 'mcap-fdv' },
];

export const myToys = [
  { slug: 'spot-the-scam', name: 'Spot the Scam', status: 'Live', verified: 3120, sponsor: null },
  { slug: 'airdrop-planner', name: 'Airdrop Planner', status: 'Live', verified: 1840, sponsor: 'SwapLane' },
  { slug: 'launch-checklist', name: 'Launch Checklist', status: 'In safety check', verified: 0, sponsor: null },
];

export const earnings = { bounties: 700, playBonus: 368, proPool: 54, held: 220, available: 902, paid: 1450 };

export const payouts = [
  { when: 'Dec 01', what: 'Bounty: Airdrop Planner for SwapLane', amount: 400, state: 'Paid' },
  { when: 'Nov 15', what: 'Play bonus, November', amount: 310, state: 'Paid' },
  { when: 'Nov 01', what: 'Pro pool share, October', amount: 42, state: 'Paid' },
  { when: 'Dec 20', what: 'Play bonus, December so far', amount: 220, state: 'On hold 14 days' },
];

export const ladder = [
  ['Explorer', 'Finished the toy and passed the quiz.', 'bg-paper'],
  ['Ready', 'Passed with a high score and no second tries.', 'bg-yellow'],
  ['Pro', 'Ready on every toy in a path for your project.', 'bg-coral'],
];
