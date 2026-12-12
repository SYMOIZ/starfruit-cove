# Starfruit Cove

A 60-second island arcade game. Help **Pip the otter** gather stars while dodging crabs and rolling coconuts.

**Play it: https://starfruit-cove.vercel.app**

## Play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys or WASD | Drag anywhere |
| Pause | P or Esc | Pause button |
| Restart | R | Pause menu |
| Sound on/off | M | Speaker button |

- Stars are worth 10. Chain them quickly for up to a x3 combo.
- Orange bonus stars are worth 50 (times your combo) and fade after a few seconds.
- A crab or coconut hit costs 20 points and breaks the combo.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # game-logic tests
npm run build    # production build in dist/
```

Built with React, Vite and HTML Canvas. All artwork is drawn in code and all audio is synthesized with the Web Audio API. Fonts: Lilita One and Fredoka (SIL Open Font License).

This is an original game. It uses no code, art or assets from any other game.

