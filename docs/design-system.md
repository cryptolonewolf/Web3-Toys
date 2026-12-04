# web3.toys design system

The rules every page follows. Written from the live site (styles/toys.css,
December 2026). Each rule is something you can check by looking at a
rendered page. Phone first: judge at 390px wide, then at 1280px.

## 1. Colour

| Token | Value | Use |
|---|---|---|
| cream | #fff8e1 | Page background. Every page. |
| ink | #1f1b2e | All text, all outlines, all hard shadows. |
| ink-soft | #3d3750 | Body copy. |
| ink-muted | #5a5470 | Labels, small print. |
| yellow | #ffd93d | Main brand colour. Always with ink text on it, never white text. |
| mint | #6bcb77 | Good news, "done", Learn chapter. |
| coral | #ff6b6b | Warnings, risk, Stay safe chapter. |
| blue | #4d9de0 | Info, Build chapter. |
| violet | #a98bff | Pro and Project Quests. |
| white | #ffffff | Cards, chips. |

- Text is always ink (or ink-soft, ink-muted). Exceptions: yellow text on an ink button, the home page headline (one brand colour per word, 2px ink outline and a 3px ink shadow), and pictures (below).
- Pictures keep their own colours: drawn toy and tool banners, and a project's sign (its logo and name on its own brand colour, in its own text colour). These are artwork, like a logo, not page colour.
- No pale tints or pastel panels. Brand colours are used at full strength, in small doses: chapter icons, buttons, chips, pictures, the closing box. Only the good/bad answer states use mint-tint and coral-tint.
- A full-strength colour block is for one thing per screen: the hero, or the closing box, or a button.

## 2. Type

- **Page headline:** Luckiest Guy as typed (the font draws lower case as small capitals, which is the uppercase look), 36 to 40px on a phone, 48 to 60px on a laptop, line height 1. One per page.
- **Chapter titles:** Luckiest Guy, 32px phone to 46px laptop.
- **Titles inside cards and forms:** Fredoka 700, 19 to 28px.
- **Body:** Nunito 700, 15 to 16px. Small print: Nunito 700, 12 to 13px, ink-muted.
- **Buttons:** Fredoka 700, 18 to 20px.
- At most 6 font families on a page (a test enforces it). Drawn toy and tool banners carry their own fonts; nothing else does.
- Lines stay short: about 45 characters on a phone. No paragraph over 3 lines above the first card.

## 3. Shape

- Outlines: 3px ink on heroes, cards and buttons; 2px ink on chips and small cards.
- Corners: 16px buttons, 18px cards, 22 to 24px heroes and chapter panels, fully round chips.
- Hard offset shadows only, never blurred: 2px (small), 4px (cards, buttons), 5 to 6px (hero, closing box).
- Chapters have no panel: they sit on the cream page, split by a 3px dashed ink line at 25%. The hero is a white card.

## 4. Components (use these, do not invent new ones)

- **Main button (`btn btn--ink`):** ink fill, yellow text, yellow-and-ink shadow, at least 52px tall. One action per screen: the top bar's button may repeat the page's main action with the same words, as a compact copy at least 44px tall; nothing else may be ink. On phones in a hero it is full width.
- **Second button (`btn`):** white fill, ink text. Never two ink buttons side by side.
- **Text link:** ink, underlined, ends with " →".
- **Chip (`chip`, `hh-chip`):** white, 2px ink outline, round. Facts and news only, never actions except the news chip.
- **Hero (`home-hero`, `hh-*`):** optional chip or one muted line above, one headline, at most one line under it, one main button, art on the right (laptop) or below the button (phone). On a phone the art may be cropped by the hero's bottom edge only if what it shows stays readable. Nothing else.
- **Chapter (`chapter`, js/chapters.js):** icon in a circle of the chapter's colour, title, one line, then one row of same-size cards that swipes on phones; arrows and "See all" on laptops, hidden when everything fits. The arrows and See all are the chapter's own small controls, not buttons: white, round, 2px ink outline, no shadow, Nunito 800 15px, at least 44px tall. A card that opens a game or course may show the same round → control in its picture's bottom corner, as the cue that the whole card is tappable.
- **Card caption (`tile-cap`):** one line under a card, Nunito 13px, ink-soft. Time and type ("5 min · Beginner") or a one-line description.
- **Coming soon strip (`soon-strip`):** one folded line; locked cards inside.
- **Page hero (`card--hero`, used by every other page):** a white card with a 3px ink outline and shadow; the label above the headline is a muted line, not a pill; the page's drawn banner sits inside it (beside the title on laptops).
- **Recommended plan:** white like the others, marked by a yellow offset shadow and its chip, never a tinted fill.
- **Closing box (`home-outro`):** yellow, ink outline, big shadow, Luckiest Guy title, one line, the main button.
- **Sponsored label:** every sponsored item shows the word "Sponsored" on the item itself, readable without tapping. Our own explainers say "Not sponsored".

## 5. Layout

- Phone first. Side gutter 16 to 18px. No sideways page scroll (rows of cards scroll, the page does not).
- Vertical gap between page sections: 24px.
- Tap targets at least 44px, main buttons 52px.
- Laptop: content column, hero in two columns (words left, art right).
- One main action per page, worded the same at the top and the bottom.

## 6. Motion and sound

- Sound is off by default.
- Anything that moves has a still version for people who ask for less motion.
- Motion is small: a press drops a button onto its shadow; cards lift a little on hover.
- No looping animation next to the headline.

## 7. Content rules

- Never invent figures, logos, quotes, testimonials or user counts. Real facts live in data JSON marked "review": true.
- Coins are site points with no cash value. No token rewards.
- Never explain how a scam or exploit works.
- Never ask for, show or store a secret key, seed phrase or recovery phrase.
- Educational, not financial advice: said once per page, in small print.
- Plain words, short sentences.
