# om-desai.netlify.app

Portfolio of Om Desai. About 16,000 simulated pieces build themselves into each project as you scroll, and every project opens into a working demo.

## Run it

```
npm install
npm run dev      # local preview
npm run build    # writes the finished site to dist/
```

Netlify reads `netlify.toml`, runs the build and publishes `dist/`.

## Where things are

| File | What it holds |
|---|---|
| `index.html` | Page text, services, process, about, contact |
| `src/content.js` | Text for the four project pop-ups |
| `src/demos.js` | The four working demos |
| `src/shapes.js` | How each 3D shape is made |
| `src/world.js` | The simulation, lighting and camera |
| `src/main.js` | Scrolling, cursor, pop-ups and contact form |

## How the 3D works

Position and speed live in two textures on the graphics card. A shader updates every piece each frame: a spring pulls it to its place in the current shape, and the cursor, clicks and gravity push it around. Pieces tumble while they move and square up as they arrive. Slower devices get lower sharpness first, then no shadows, then fewer pieces.

Visitors who turn off animation in their system settings see still shapes. If 3D is unavailable, the page and demos still work.
