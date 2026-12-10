// PLACEHOLDER creators. Shop names and numbers are made up.
export const creators = [
  { id: 'buildwithaki', name: 'BuildWithAki', tagline: 'Basics, done kindly', color: 'yellow', toys: 7, learners: 71200, verified: true, sign: 'Aki' },
  { id: 'safetysquad', name: 'Safety Squad', tagline: 'Scam-proof your friends', color: 'mint', toys: 4, learners: 44500, verified: true, sign: 'SS' },
  { id: 'pixelpals', name: 'Pixel Pals', tagline: 'Memes with a lesson', color: 'orange', toys: 3, learners: 34900, verified: true, sign: 'PP' },
  { id: 'hexhouse', name: 'HexHouse Labs', tagline: 'Tokenomics you can taste', color: 'pink', toys: 2, learners: 14200, verified: false, sign: 'HX' },
  { id: 'moonmakers', name: 'Moon Makers', tagline: 'Launch day, rehearsed', color: 'sky', toys: 2, learners: 17100, verified: true, sign: 'MM' },
  { id: 'toolshed', name: 'The Tool Shed', tagline: 'Handy tools for builders', color: 'lilac', toys: 3, learners: 15500, verified: false, sign: 'TS' },
  { id: 'minimarket', name: 'MiniMarket DAO', tagline: 'Small bets, big lessons', color: 'yellow', toys: 1, learners: 16500, verified: false, sign: 'MD' },
  { id: 'questforge', name: 'QuestForge', tagline: 'Quests for curious players', color: 'coral', toys: 1, learners: 6200, verified: true, sign: 'QF' },
];
export const creatorById = Object.fromEntries(creators.map((c) => [c.id, c]));
