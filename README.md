# Portfolio

**[pritamchavhan.vercel.app](https://pritamchavhan.vercel.app)**

![A truss bridge bending under two weights](public/og.jpg)

The first screen is a truss bridge. Drop weights on it until it breaks. Then scroll, and the same 900 blocks rebuild themselves into each of my projects.

## How it works

- **The bridge is really solved.** `src/truss.js` uses the direct stiffness method, the one taught in structural analysis. Members change colour with the force in them, and the bridge fails when one goes past its limit.
- **900 blocks, one draw call.** `src/layouts.js` says where every block goes in every scene. `src/main.js` blends between two scenes as you scroll.
- **Real numbers.** 616 blocks for 616 guideline pages, 100 per wall for the percentages, one per GitHub contribution.
- **Works without the show.** There's a 30-second text version, reduced motion is respected, and without WebGL you still get the full page.

## Run it

```
npm install
npx vite
```

Built with three.js and Vite, with AI help on the code. Typeface: Overpass.
