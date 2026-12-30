# 🎆 Digital New Year Party

**Malam Tahun Baru · Kembang Api & Dapur Bakar 3D**

Celebrate the countdown to midnight from your browser. Digital New Year Party is an interactive 3D New Year's Eve game inspired by the Indonesian tradition of enjoying fireworks and grilling together. Choose your favorite fireworks, light up the night sky, or take charge of the grill.

> Two ways to celebrate. One virtual New Year's Eve.

### [▶ Play the Game — Free Online](https://laxmiechan.github.io/Digital-New-Year-Party/)

Open the link in a modern browser with WebGL 2 support. No installation or GitHub account is required to play. Each player has their own session; the game does not currently support shared real-time multiplayer.

## ✨ Game modes

### 🎇 Main Kembang Api — Fireworks

- Play with three virtual firework types: handheld sparklers, firecrackers, and sky rockets.
- Switch between hand, courtyard, and sky camera perspectives.
- Build your score and combos, and trigger a **Grand Finale**.
- Enjoy an in-game 60-second countdown and an automatic midnight celebration, with colorful 3D particle effects and sound.

### 🍢 Dapur Bakar — BBQ

Choose from four Indonesian-inspired dishes:

| Menu | In-game challenge |
| --- | --- |
| Sate Ayam | Chicken skewers with peanut sauce |
| Barbekue | Grilled steak and sausages with honey BBQ sauce |
| Ikan Bakar | Grilled fish with spicy sweet soy sauce |
| Jagung Bakar | Sweet corn with spicy butter |

Fan the virtual coals, brush on sauce, and turn the food at the right time. Manage the heat and cooking progress to serve your dishes and earn up to three stars.

## 🎮 Controls

Play with a mouse and keyboard on desktop, or use the on-screen controls and touch gestures on mobile.

| Key / interaction | Action |
| --- | --- |
| Click / tap | Interact with the scene or use the selected tool |
| Drag / swipe | Aim or move the virtual hand |
| Space | Primary action |
| 1 / 2 / 3 | Select firework type or BBQ tool |
| V | Change camera perspective |
| F | Grand Finale (fireworks mode) |
| M | Toggle sound |
| Esc / P | Pause or resume |
| R | Restart current mode |

The game saves best scores, BBQ stars, and sound preferences in browser local storage. Progress stays on the current browser and origin.

## 🛠️ Built with

- **React** and **TypeScript** — user interface and game state
- **Three.js** — interactive 3D scenes and effects
- **Web Audio API** — procedural sound effects
- **Tailwind CSS** — responsive interface
- **Vite** — development server and production builds
- **Lucide React** — interface icons

## 🚀 Run locally

You'll need Git, Node.js 24 (recommended), and [Bun](https://bun.sh/). The repository includes a Bun lockfile for reproducible dependencies.

```bash
git clone https://github.com/laxmiechan/Digital-New-Year-Party.git
cd Digital-New-Year-Party
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in a modern browser with WebGL 2 support. Select **Main Kembang Api** or **Dapur Bakar** from the title screen.

### Development commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the Vite development server on port 3000 |
| `bun run build` | Create a production build in `dist/` |
| `bun run preview` | Preview the production build locally |
| `bun run lint` | Run the TypeScript type checker |
| `bun test` | Run game rules tests |

The public game is deployed via GitHub Pages. The GitHub Actions workflow type-checks, tests, and builds the project with the correct base path before publishing `dist/`. Changes pushed to `main` trigger a new deployment.

## 📁 Project structure

```text
Digital-New-Year-Party/
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── components/       # Title screen, game HUDs and status dialogs
    └── game/
        ├── engine.ts     # Three.js game loop and input handling
        ├── models.ts     # 3D environment and object models
        ├── textures.ts   # Procedural scene textures
        ├── audio.ts      # Sound effects
        ├── rules.ts      # Scoring, cooking rules and saved progress
        └── types.ts      # Game data types
```

## 💡 About the project

Created by [Laxmie Chan](https://github.com/laxmiechan) as an interactive browser-based celebration. The game interface is in Bahasa Indonesia.

This is a virtual simulation. It includes bright flashing effects and optional sound; play comfortably and use the mute or pause controls whenever needed.

**Selamat Tahun Baru! 🎉**
