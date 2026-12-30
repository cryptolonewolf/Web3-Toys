// The "quick taste" on each toy page: three cards, two buttons each.
// Plain, general safety facts only. Toys without their own set use the one at the bottom.
// learn: the three things the toy page says you will learn (PLACEHOLDER wording, review before going live).
const TF = ['True', 'False'];

export const tastes = {
  'spot-the-scam': {
    labels: ['Scam', 'Legit'],
    cards: [
      ['"Hi, support here. Send your seed phrase so we can fix your wallet."', 0, 'Real support never asks for your seed phrase.'],
      ['You open your exchange app yourself and turn on two-step login in settings.', 1, 'You started it, in the real app. That is a good habit.'],
      ['"Send 1 ETH and get 2 back within an hour. Limited spots!"', 0, 'Nobody doubles your money. Hurry plus a big promise is a classic scam.'],
    ],
    learn: ['The tricks scammers use in DMs and emails', 'How to check a message before you click', 'What real support will never ask for'],
  },
  'genesis-block': {
    labels: TF,
    cards: [
      ['Bitcoin started running in 2009.', 0, 'The first Bitcoin block was made in January 2009.'],
      ['One person can quietly edit an old block.', 1, 'Each block links to the one before it, so a change breaks the chain and everyone can see it.'],
      ['Every new block points back to the block before it.', 0, 'That link is what makes it a chain.'],
    ],
    learn: ['Where crypto came from', 'What a block and a chain really are', 'Why nobody can quietly change the past'],
  },
  'not-your-keys': {
    labels: TF,
    cards: [
      ['Whoever has your seed phrase controls your wallet.', 0, 'The seed phrase is the master key. Keep it offline and private.'],
      ['A wallet app keeps your coins inside your phone.', 1, 'Coins live on the blockchain. Your wallet holds the keys that move them.'],
      ['A swap trades one token for another.', 0, 'Yes. Always check the token address before you swap.'],
    ],
    learn: ['What a wallet really holds', 'Why your seed phrase is everything', 'How tokens and swaps work'],
  },
  'dont-get-rekt': {
    labels: ['Safe', 'Risky'],
    cards: [
      ['Bookmark the official site and only use the bookmark.', 0, 'Fake sites copy real ones. A bookmark skips the fakes.'],
      ['Click a link in a DM to claim a surprise airdrop.', 1, 'Surprise airdrop links are a top way wallets get drained.'],
      ['Keep a photo of your seed phrase on your phone.', 1, 'Photos get synced and leaked. Write it on paper instead.'],
    ],
    learn: ['Habits that keep your money safe', 'How to spot a fake site', 'Where to keep your seed phrase'],
  },
  'dead-projects': {
    labels: ['Good sign', 'Warning sign'],
    cards: [
      ['No updates on the site or socials for a year.', 1, 'Silence is one of the clearest signs a project has stopped.'],
      ['The team ships updates and talks about them often.', 0, 'Regular, visible work is a healthy sign.'],
      ['Most of the money in its trading pool was pulled out.', 1, 'When liquidity leaves, it gets hard to sell. Big warning.'],
    ],
    learn: ['The signs of a project gone quiet', 'How to check activity yourself', 'Why liquidity matters'],
  },
  'mcap-fdv': {
    labels: TF,
    cards: [
      ['Market cap is price times the tokens in circulation.', 0, 'Yes. Tokens still locked are not counted.'],
      ['FDV also counts tokens that are not unlocked yet.', 0, 'FDV is the value if every token existed today.'],
      ['A low token price means the project is cheap.', 1, 'Price alone says little. Supply changes everything.'],
    ],
    learn: ['What market cap really measures', 'Why FDV can be much bigger', 'Why price alone can fool you'],
  },
  'token-split': {
    labels: ['Good sign', 'Warning sign'],
    cards: [
      ['One wallet holds half of all the tokens.', 1, 'One big holder can sell and crash the price.'],
      ['Team tokens unlock slowly over a few years.', 0, 'Slow unlocks mean the team cannot dump all at once.'],
      ['Tokens are spread across many different holders.', 0, 'A wide spread is usually healthier.'],
    ],
    learn: ['How to read who holds a token', 'What unlocks are', 'Red flags in a token split'],
  },
  'links-checker': {
    labels: ['Real', 'Fake'],
    cards: [
      ['uniswap.org', 0, 'This is the official address.'],
      ['un1swap.org', 1, 'A 1 in place of an i. Look at every letter.'],
      ['uniswap-airdrop-claim.com', 1, 'Extra words like "airdrop" or "claim" are a common trick.'],
    ],
    learn: ['How lookalike links are made', 'Where to find official links', 'A quick check before you connect'],
  },
};

const general = {
  labels: TF,
  cards: [
    ['Real support will never ask for your seed phrase.', 0, 'Never. Anyone asking for it is trying to take your wallet.'],
    ['If a deal sounds too good to be true, it usually is.', 0, 'Big, fast, guaranteed returns are the oldest trick there is.'],
    ['You need to connect a wallet to play toys here.', 1, 'No wallet needed, ever. Toys run in your browser.'],
  ],
  learn: ['The key idea, in plain words', 'A hands-on way to try it', 'The mistakes to avoid'],
};

export const tasteFor = (slug) => tastes[slug] || general;
