# web3.toys design patterns

What the best sites do, written as checks you can do by looking, and how
web3.toys does the same thing in its own style (docs/design-system.md wins
on colours, fonts, outlines and shadows). Build every page from these;
review against them once.

References, captured December 2026:
- **Phantom** (phantom.com home): restraint, one action, picture cards.
- **Brilliant** (brilliant.org home): a learning product that shows the
  learning itself.
- **Duolingo**: pending. Its site blocks automated capture, so this waits
  for screenshots.

Our proven parts (Project Quests page, `academy/`): hero with art, chapter
row of picture cards, closing box. Reuse them; do not redesign them per page.

## Page shape

1. **Three-part hero.** One muted line above, one headline, at most one line
   under it, one main button, one picture. *(Phantom)*
   Ours: `home-hero` / `hub-hero`; the muted line names real things ("Quests
   on Pump.fun, Zora + 3 more"), never a vague count.
2. **The picture is the product working.** The hero art shows the actual
   learning moment (a real question, a real chart), not a logo or mood art.
   *(Brilliant's fan of lesson screens)*
   Ours: a fan of real toy screens or the reward you earn (the certificate).
3. **One action, same words, three times.** Top bar, hero, closing box.
   Nothing else is ink. *(Phantom)*
4. **Proof is quiet and true.** One small muted line, or a strip of small
   seals, right under the hero or inside the closing box. *(Both)*
   Ours: only true statements ("Free. Checked against each project's own
   docs."). No invented numbers, awards or testimonials, ever.
5. **Big, calm ending.** A two-line headline and the main button, with more
   space inside it than any other block. *(Both)*
   Ours: `home-outro` with large inner padding; sections stay 24px apart.
6. **Small print once, last.** *(Phantom)* The footer carries "Not financial
   advice"; a page adds only what is specific to it.

## Cards and rows

7. **A card is one sentence plus one picture.** Sentence of 12 words or
   fewer on top; picture fills at least 60%; no tags inside. *(Phantom)*
   Ours: Fredoka sentence, drawn picture, the Sponsored label on the picture,
   time and reward in the caption under the card ("5 min · Quiz +
   certificate").
8. **The picture shows the topic, not a brand.** Each card's art is
   different and says what you will learn (a curve, a post turning into a
   coin). *(Phantom's $200 trade, Brilliant's lesson screens)*
9. **A chapter is a label then one row.** The next card peeks in on phones;
   arrows and See all on laptops; a count on phones ("5 quests. Swipe to see
   them all."). *(Phantom)*
10. **Colour marks chapters, not items.** *(Phantom)* Ours: the chapter icon in its full brand colour; no tinted panels.
11. **A card says it can be tapped.** The round → control in the picture's
    corner. *(Brilliant's buttons on every block)*

## Choosing

12. **Let people pick their level in one tap.** Two answers right under the
    headline ("I'm a learner" / "I'm a parent or teacher") route to the right
    place. *(Brilliant)* Ours, where a page serves two audiences: the main
    button plus one white second button, never two ink buttons.
13. **Tabs instead of more sections.** One block with pill tabs (Math /
    Coding) shows one set at a time. *(Brilliant)* Ours: chip tabs above a
    chapter row when a page has more than one list of the same kind.
14. **Feature block = picture of the real screen, short headline, two
    sentences, one text link →.** *(Brilliant)* Ours: for Pro, Tools and For
    Projects pages.

## Review (cheap)

One check per page against this file and design-system.md, on rendered
phone and laptop screenshots, by a light model. At most 3 rounds; then the
founder decides. Re-run only the check that failed.
