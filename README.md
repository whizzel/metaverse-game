# Corner Table

A 3D café you can walk around in with other people. Pull up a chair next to someone and talk: only the people near you can hear.

## Run it

You need Node 22.18 or newer. There is no database and nothing to configure.

```sh
npm install
npm run dev
```

Open http://localhost:5200 in two browser windows and walk into both. To use another port: `PORT=8080 npm run dev`.

For the real thing: `npm run build`, then `npm start`. One Node process serves the page and the WebSocket on one port.

| | |
| --- | --- |
| Walk | WASD or arrow keys, or click or tap the floor |
| Sit | Click a chair |
| Talk | Enter, type, Enter |
| Look around | Drag. Scroll or pinch to come closer |
| Private room | Add `?room=any-name` to the address |

## How it works

- **`shared/room.ts`** is the floor plan: walls, tables, chairs, collisions and finding a way around them. The browser and the server run the same file, so they never disagree about where a table is.
- **`server/cafe.ts`** is one room. Your browser moves you right away and tells the server 15 times a second. The server checks every step: how far you could have walked in that time, and whether something was in the way. If a step is impossible it puts you back.
- **Chat stays local.** The server only sends a message to people within 4 metres. It never reaches anyone else's browser.
- **`src/game.ts`** is the connection and everything that moves. Other people are drawn 130 ms late, gliding between updates, so they walk smoothly on an uneven network. If your connection drops, you come back to the same spot within a minute.
- **`src/furniture.tsx`** and **`src/paint.ts`** build the whole room in code. There are no model or picture files.

`npm test` checks the rules: every chair is reachable, an honest walk is never refused, and teleporting, speeding, walking through the counter, taking a taken chair and spamming are.

## Limits

Rooms live in the memory of one server process, 24 people each. Several servers would need something shared between them, such as Redis.

Built with React Three Fiber, `ws` and TypeScript. Fonts: Rozha One and Hanken Grotesk.
