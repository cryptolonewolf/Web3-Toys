// THE ONE THEME FILE. Change a colour, font or size here and the whole site follows.

export const colors = {
  cream: '#fff8e1',   // page background
  paper: '#fffdf5',   // cards and panels
  ink: '#1f1b2e',     // outlines, text, shadows
  coral: '#ff6b6b',   // main buttons
  // topic colours
  yellow: '#ffd93d',  // Basics
  pink: '#ff8fc7',    // Tokenomics
  sky: '#6ec6ff',     // Launch
  orange: '#ff9f43',  // Marketing
  mint: '#7ddc8a',    // Safety
  lilac: '#b9a2ff',   // Tools
  shelf: '#c8894a',   // wooden shelves
  shelfDark: '#9c6430',
};

// Each topic: its label and colour name from above.
export const topics = {
  basics: { label: 'Basics', color: 'yellow' },
  tokenomics: { label: 'Tokenomics', color: 'pink' },
  launch: { label: 'Launch', color: 'sky' },
  marketing: { label: 'Marketing', color: 'orange' },
  safety: { label: 'Safety', color: 'mint' },
  tools: { label: 'Tools', color: 'lilac' },
};

export const fonts = {
  display: ['"Luckiest Guy"', 'Fredoka', 'system-ui', 'sans-serif'], // big shouty titles
  body: ['Fredoka', 'system-ui', 'sans-serif'],                     // everything else
};

export const outline = '3px';           // thick dark outline width
export const radius = { toy: '18px', chip: '999px', panel: '22px' };
export const shadow = {
  toy: '4px 4px 0 #1f1b2e',            // hard offset shadow
  lift: '6px 8px 0 #1f1b2e',           // when a toy is hovered
  small: '2px 2px 0 #1f1b2e',
};
export const spacing = { gutter: '16px', page: '1400px' };
