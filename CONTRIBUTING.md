# Contributing

Thanks for helping to build the campus. Fixing a wrong place name counts as much as modelling a building.

## Set up

You need Node 22.18 or newer.

```sh
git clone https://github.com/whizzel/metaverse-game.git
cd metaverse-game
npm install
npm run dev
```

Open http://localhost:5200 in two windows to see two people. You don't need a `.env`; `.env.example` lists what you could set.

## Make a change

`main` is protected, so every change comes in through a pull request.

1. Start from the newest `main`: `git switch main && git pull`
2. Make a branch: `git switch -c feat/c1-building`. Use `feat/`, `fix/` or `docs/` and a short name.
3. Keep it small: one building or one fix.
4. Check it: `npm test` and `npm run build`
5. Push the branch and open a pull request. Add a picture if something looks different.

GitHub runs the same checks. After they pass and @whizzel approves, it can be merged. Using an AI agent? It has to follow `AGENTS.md`, and you are responsible for what it writes.

## Where things are

```
server/    the web server, and who is where (place.ts)
shared/    runs in the browser and on the server
  campus/  map.ts, ground.ts, obstacles.ts, trees.ts, walking.ts, landmarks.ts; import it from index.ts
  cafe.ts  the café in the food court
src/       the browser
  ui/      buttons, chat, the map
  game/    the connection and everything that moves
  scene/   camera, people, the inside of the café
  campus/  ground, buildings, entrances, signs, and campus.tsx that puts it all together
  places/  one file for each spot on the campus
  parts/   what several places use: meshes, painted surfaces, plants, rails, cars
scripts/   makes shared/campus/map.json from OpenStreetMap
```

| To change | Look in |
| --- | --- |
| Names, doors, boards and places of buildings | `shared/campus/map.ts` |
| How high the ground is, steps | `shared/campus/ground.ts` |
| What you can't walk through | `shared/campus/obstacles.ts`, `shared/campus/trees.ts` |
| How buildings look | `src/campus/buildings.tsx`, `src/campus/entrances.tsx` |
| One spot, such as the shops or the temple | its file in `src/places/` |
| Trees and palms | `src/parts/plants.tsx` |
| Signs, windows and other painted surfaces | `src/parts/paint.ts` |
| The café in the food court | `shared/cafe.ts`, `src/scene/cafe.tsx` |
| Buttons, chat and the map | `src/ui/` |
| Joining, moving and chat on the server | `server/place.ts` |
| Messages between browser and server | `shared/protocol.ts` |

A new spot gets its own file in `src/places/` and one line in `src/campus/campus.tsx`. Places don't import from each other: what two of them need goes into `src/parts/`.

In the code x is east, z is south and y is up, all in metres.

## Add or improve a building

Take these photos in daylight:

1. The whole front, from as far back as you can
2. Both front corners, so that two sides show
3. The entrance and its name boards, straight on
4. One window close up, and the edge of the roof
5. What is in front of it: road, trees, walls

A person standing at the door in one photo gives the real height. Ask before you photograph someone, and don't put photos in the repo.

Then find the building in `NAMES` at the top of `shared/campus/map.ts`. The number is its id on OpenStreetMap. C3 is the example of a building done closely after a photo (`photo: true`, drawn by `photoWall` in `src/campus/buildings.tsx`).

Is a road or an outline wrong? Fix it on [OpenStreetMap](https://www.openstreetmap.org/way/700552485), then run `node scripts/build-campus.mjs`.

## Good to know

- Rules live in `shared/` and are tested in `shared/cafe.test.ts`, `shared/campus/campus.test.ts` and `server/place.test.ts`. Add a test when you add a rule.
- Look at your change with a phone-sized window too.
- Never commit `.env` or any password. Found a security problem? Tell @whizzel privately, not in an issue.
