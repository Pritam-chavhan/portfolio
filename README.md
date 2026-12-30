# Portfolio

**[pritamchavhan.vercel.app](https://pritamchavhan.vercel.app)**

![A cable-stayed bridge drawn like an engineering drawing, with one cable plucked and labelled RAG](og.jpg)

The page is a drawing set, the way a civil engineering project is drawn. The first sheet is a cable-stayed bridge from civil engineering to AI, and every stay cable is a skill. Sweep across the cables and they ring. Run a load test and a truck crosses: the deck sags and the cables near it take the load.

## How it works

- **The cables are real plucked strings.** `js/pluck.js` synthesizes each note with the Karplus–Strong algorithm. Every cable has the same tension, so pitch goes as one over length, snapped to a pentatonic scale so any sweep sounds good.
- **Fast sweeps never miss a cable.** `js/strings.js` tests the pointer's whole path between two frames against each cable, the same trick that makes strums land in [Tensile](https://github.com/Pritam-chavhan/tensile).
- **Each project's drawing works.** `js/demos.js`: KNOT routes mail to events or to a person, Mirro's notes sort into themes, Clause Finder checks a quote word for word, and MedRAG lights the pages it cites out of 616.
- **No framework, no dependencies.** Plain HTML, CSS and JavaScript. `scripts/build.mjs` only copies the files and stamps asset versions. It works without sound, respects reduced motion, and reads fine with a screen reader.

## Run it

```
node scripts/serve.mjs
```

Then open http://localhost:5173. Built with AI help on the code. Typeface: Overpass.
