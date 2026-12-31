# Campus Walk

The Vadgaon campus of Sinhgad College of Engineering, Pune, as a 3D world you walk around in with other people. Run up the hill, meet at the cricket ground, or sit down in the food court. Only people near you can hear you.

**Walk in: https://campus-walk.fly.dev**

Made by a student. This is not an official project of the college.

## Run it

You need Node 22.18 or newer. There is no database, and nothing you have to configure.

```sh
npm install
npm run dev
```

Open http://localhost:5200 in two browser windows and walk into both. To use another port, copy `.env.example` to `.env` and change it there, or run `PORT=8080 npm run dev`.

For the real thing: `npm run build`, then `npm start`. One Node process serves the page and the WebSocket on one port.

| | |
| --- | --- |
| Walk | WASD or arrow keys, or click or tap where you want to go |
| Run | Hold Shift. Long clicks run by themselves |
| Map | M, then pick a place to jump there |
| Talk | Enter, type, Enter |
| Sit | Click a chair in the food court |
| Look around | Drag. Scroll or pinch to zoom |
| Private campus | Add `?room=any-name` to the address |

## What is real and what is not

Roads, building outlines, the cricket ground and the hills are real, from OpenStreetMap and satellite height data. Eleven buildings are modelled after photos: C1, C2, C3, D1 and D2 of the engineering college, the Cultural Center, Pharmacy, Architecture, Dental, the Institute of Management and Kashibai Navale. Which side the Kashibai Navale porch is on is a guess. The engineering blocks and Pharmacy have the walls of the C3 photo; the gates of C2, D1, D2 and Pharmacy are copied from C1. The Central Bank in the corner of C1, the shopping complex on the north side of the road, the hall with the Bank of Baroda and the corner of C1 and D1 are after street pictures. Which shop is behind which shutter is partly a guess. The low building across from the Central Bank is on the satellite picture; what it is used for is not known, so it has no name. The curved back of Dental stands on a rock above the cricket ground, which is flat; satellite heights blur that into a slope, so the height of the rock is judged from a photo. The Snacks Centre and the Ganpati temple north of Dental, the floor and wall at the sunset point, the road under the trees and the bend at Sada Sundaram are after photos; where exactly the bus and the benches stand is by eye. The iron stairs from the sunset point to the parking of Dental, the locked yard with the transformer and the road from there up to the college parking are after satellite pictures and a photo; how far down the parking lies and where that road enters are judged from them. The Cultural Center with its open stage, the stone steps across from it, the girls hostel at their side and the S.V.C.P. canteen are after photos. Both girls hostels are not on the map: G1, G2 and the one gate between them are read off a satellite picture. How many floors they have, how many stone steps there are, and the porch and doors behind the gate are judged by eye. The canteen stands on the south side of that gate because its photo shows the gate on its left; the pin on the map is a few metres further north. SpringDale has a wall all around and one gate, next to Manju, as a student told us; the line of the wall is judged from a satellite picture. The Hanuman temple, the second ground, the courts, the pool, the sunset point and the pink building are placed with a satellite picture. Kashibai Navale has its porch on the north side, at the parking, and the canteen at its back, on the south side: the compass in the street pictures shows which way they look. You can walk into the courtyard of A block of the boys hostel. Which building that is, is a guess: a link gave only how far east it is. North of C3 the hills are 40% lower than in the height data, and around Dental almost flat, because people who study there say the data is too steep. How many coloured steps there are is a guess. Roads are level from side to side and the ground between a road and a door is flat, as in photos; the height data alone makes them slant. The parking across the road is traced from a satellite picture, it lies three steps below the road, and its small house and bikes are placed by eye. The flat court of grey stone between C1 and C2, at the top of the coloured steps, is after a photo; a student told us that the coloured steps go straight from the road up to it. How the court goes on to the road at D1 is a guess. Across that road the way to STES Racing goes up between D1 and D2 after a photo and a satellite picture: a flight, a landing with a way into both buildings, another flight. How many steps there are, the doors at the landing and how the sheds of STES Racing look are guesses. The painted steps and boards of D2 are after a photo. The road at D1 is lower than in the height data so that the court can be flat. The coloured steps between C1 and C2 are also from photos, but where they stand is worked out from the slope and the buildings around them.

A walk with a phone on 31 December 2026 gave the photos for: the College of Architecture with its coloured window boxes, raised way and gate; the curved path between it and Pharmacy; the way along Pharmacy; the stairs between Pharmacy and C3; the round stone tower and bridge between C3 and the Cultural Center and the garden behind it; STES Rocketry at the bottom of C2; the flat blue tiles, two flights and round beds of the coloured steps; the lion on the girls hostel; the sweet shop in Dental; and the red steps with four benches beside the road between the shops and the bank. Guesses in there: the multipurpose hall is the building just south of Architecture, across the lane from the girls hostels (told from memory, not confirmed); Post Graduate Studies is the long low building on the road to the Institute of Management; where exactly the gates, the red board, the sweet shop and the side door of the Institute of Management are; how many steps the stairs have; and the bright shapes on the wall of Architecture, which are our own drawing.

Everything else about how things look is made up: other buildings, most floor counts and every tree. The main gate stands where the map has a public gate on Sinhgad Institute Road, but its design is made up too.

To fix a road or a building, correct it on [OpenStreetMap](https://www.openstreetmap.org/way/700552485) and run `node scripts/build-campus.mjs`. Names of places are at the top of `shared/campus.ts`.

## How it works

- **`shared/`** holds the two places, the campus and the café in the food court: what is solid, how high the ground is, and how to find a way around things. The browser and the server run the same files, so they never disagree about where a wall is.
- **`server/place.ts`** is one place with people in it. Your browser moves you right away and tells the server 15 times a second. The server checks every step: how far you could have got in that time, and whether something was in the way. If a step is impossible it puts you back.
- **You only get what you can see.** People within 90 metres are sent 15 times a second. Everyone else is a dot on the map, sent once a second. Chat goes to people within 4 metres and never reaches another browser.
- **`src/game.ts`** is the connection and everything that moves. Others are drawn 130 ms late, gliding between updates, so they walk smoothly on an uneven network. If your connection drops, you come back to the same spot within a minute.
- **`src/campus.tsx`**, **`src/plants.tsx`**, **`src/parking.tsx`**, **`src/north.tsx`** (Dental, temple, grounds), **`src/south.tsx`** (Kashibai Navale, its parking, the canteen), **`src/hostel.tsx`**, **`src/stage.tsx`** (Cultural Center), **`src/girls.tsx`** (open amphitheatre, girls hostels, S.V.C.P. canteen), **`src/cars.tsx`**, **`src/fronts.tsx`** (doors, Central Bank), **`src/shops.tsx`** (shopping complex, the corner of C1 and D1), **`src/racing.tsx`** (way to STES Racing, entrance of D2), **`src/plaza.tsx`** (the coloured steps and the court above them), **`src/arch.tsx`** (Architecture, the ways at Pharmacy, the stairs next to C3), **`src/tower.tsx`** (round tower, garden, STES Rocketry), **`src/around.tsx`** (multipurpose hall, Post Graduate Studies, gates, lion), **`src/redsteps.tsx`** (red steps at the shops), **`src/rails.tsx`** (pipes and steps used in several places), **`src/bend.tsx`** (sunset point, Snacks Centre, Ganpati temple, the road under the trees, the wall of SpringDale), **`src/avenue.tsx`** (the road in front of the C blocks) and **`src/furniture.tsx`** build everything you see in code. There are no model or picture files. **`src/sight.ts`** decides which place names you see: only those of places in view.

`npm test` checks the rules: every landmark and chair can be reached, honest walking is never refused, and teleporting, speeding and walking through walls are.

## Put it online

It runs on [Fly.io](https://fly.io) in Singapore, on one small machine (`Dockerfile`, `fly.toml`). Whatever is merged into `main` goes live by itself, after the checks pass (`.github/workflows`). The key for it is the secret `FLY_API_TOKEN` in the GitHub environment `live`, which only `main` can use. By hand, from an up-to-date `main`:

```sh
fly deploy --ha=false
```

Keep `--ha=false`: two machines would be two separate campuses. The build runs the tests first. A deploy disconnects everyone for a few seconds, so don't merge during an event. To go back, find the older image with `fly releases --image` and run `fly deploy --ha=false --image <image>`.

## Help build it

New people are welcome. `main` is protected: every change comes in through a pull request that passes the checks and is approved. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to set up, where things are and how to add a building from photos. AI agents follow [AGENTS.md](AGENTS.md).

## Limits

A campus holds 150 people and draws the nearest 30. Everything lives in the memory of one server process; several servers would need something shared between them, such as Redis. A restart sends everyone out; browsers come back in by themselves.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. `shared/campus.json` is made from it and is under the same licence. Heights: Copernicus DEM GLO-90 through [Open-Meteo](https://open-meteo.com/). These buildings were modelled by looking at [photos by DesiBoy101](https://commons.wikimedia.org/wiki/Category:Sinhgad_College_of_Engineering) on Wikimedia Commons (CC BY 4.0) and others; no photo is included. Built with React Three Fiber, `ws` and TypeScript. Fonts: Rozha One and Hanken Grotesk.
