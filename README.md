# Block Buster

A Block Blast–style puzzle: drag shapes onto a **9×9** board, clear full rows and columns, chain combos, and unlock **32 aesthetic looks**.

**Play:** https://rajpootatif160-spec.github.io/block-blast/

## Features
- 9×9 grid with a tray of 3 classic pieces (singles, lines, squares, L, T, S, corners, U, plus). The tray refills when all three are placed, and generation keeps at least one piece placeable whenever the board still has room.
- Drag and drop with mouse or touch. On a phone the piece lifts above your finger so you can see where it will land. A ghost preview snaps to the grid; invalid drops return to the tray, and pieces that cannot fit are greyed out.
- Scoring is chunky on purpose: **50 points per block** placed, a triangular line payout (**1 line 1,000, 2 lines 3,000, 3 lines 6,000, 4 lines 10,000…**), a **×combo** streak (×2, ×3, ×4…), and **20,000 × combo** for a board clear. The score races up in under 0.6s with flying +points and a mid-game **NEW BEST!** banner.
- Full rows and columns clear together, with glow, particles, combo popups, a **DOUBLE!** / **TRIPLE!** bonus callout on multi-line drops, and a **Board Clear!** / **Perfect!** celebration when the board empties. Clearing the whole board also switches to the next look mid-game.
- Pieces start easy (small lines, 2×2, small L) and gradually get tougher. Score milestones also unlock the next look in longer games (first new look at 10,000, then stretching out to 3,000,000). 32 data-driven themes (jewel, pastel candy, frosted glass, sunset, soft neon, marble gold, ocean, sakura, matcha, galaxy, ember, arctic, vaporwave, kraft wood, and more), each with its own palette, block style, and board. A gallery shows every look, locked or unlocked; pick any unlocked look, or leave Auto on to follow clears and milestones. Progress is saved in `localStorage` (`blockbuster-v3`; older v2 scores are migrated ×10, v1 ×100).
- Game over when no tray piece fits, with a top-10 high-score list. Kenney CC0 sounds and a mute button. Mobile-first, no page scroll.

## Develop

```
npm install
npm run dev          # Vite dev server
npm run build        # production bundle in dist/ (base: ./)
node tests/engine.mjs
node tests/e2e.mjs   # Playwright: drag, line clear, board-clear theme switch, gallery, game over
```

## Credits
Sound effects are samples from Kenney's starter kits. Kenney's sound effects are CC0. Font: Fredoka (OFL) via @fontsource.
