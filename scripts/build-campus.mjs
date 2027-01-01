// Turns OpenStreetMap and height data into shared/campus/map.json. Run it again when the map gets better:
//   node scripts/build-campus.mjs
import { writeFile } from "node:fs/promises";

const CAMPUS = 700552485; // OpenStreetMap way with the campus boundary
const BOX = { s: 18.459, w: 73.83, n: 18.4712, e: 73.8395 };
const ORIGIN = { lat: 18.46607, lon: 73.83454 };
const AGENT = { "user-agent": "campus-map-script" };
const HGRID = 60; // metres between two height samples. The source has one every 90, so finer adds nothing

const M = 111320;
const cos = Math.cos((ORIGIN.lat * Math.PI) / 180);
/** x is east, z is south, in metres from the middle of the campus. */
const flat = (p) => [Math.round((p.lon - ORIGIN.lon) * M * cos * 10) / 10, Math.round(-(p.lat - ORIGIN.lat) * M * 10) / 10];

const query = `[out:json][timeout:50];(way(${BOX.s},${BOX.w},${BOX.n},${BOX.e});node(${BOX.s},${BOX.w},${BOX.n},${BOX.e})[barrier=gate];);out geom tags;`;
const osm = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: AGENT, body: new URLSearchParams({ data: query }) });
if (!osm.ok) throw new Error(`OpenStreetMap answered ${osm.status}. Try again in a minute.`);
const { elements } = await osm.json();

const ring = (e) => {
  const p = e.geometry.map(flat);
  if (p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
  const area = p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0) / 2;
  return { p: area < 0 ? p.reverse() : p, area: Math.abs(area) };
};
const WIDTH = { primary: 12, secondary: 10, tertiary: 8, residential: 6.5, unclassified: 6, service: 5, track: 3.5, footway: 2, path: 1.8, steps: 2, pedestrian: 4 };

const ways = elements.filter((e) => e.type === "way" && e.geometry && !e.tags?.tunnel);
const border = ring(ways.find((e) => e.id === CAMPUS)).p;
const buildings = ways.filter((e) => e.tags?.building && e.geometry.length > 3).map((e) => {
  const { p, area } = ring(e);
  return { id: e.id, p, area: Math.round(area), ...(e.tags["building:levels"] && { floors: Math.max(1, Math.round(+e.tags["building:levels"])) }) };
}).filter((b) => b.area > 8);
const roads = ways.filter((e) => WIDTH[e.tags?.highway]).map((e) => ({ w: WIDTH[e.tags.highway], p: e.geometry.map(flat), ...(["footway", "path", "steps", "track"].includes(e.tags.highway) && { path: 1 }) }));
const fields = ways.filter((e) => ["pitch", "playground"].includes(e.tags?.leisure)).map((e) => ({ id: e.id, p: ring(e).p }));
const gates = elements.filter((e) => e.type === "node").map(flat);

const [x0, z0] = flat({ lat: BOX.n, lon: BOX.w }).map((v) => Math.floor(v / HGRID) * HGRID);
const [x1, z1] = flat({ lat: BOX.s, lon: BOX.e }).map((v) => Math.ceil(v / HGRID) * HGRID);
const nx = (x1 - x0) / HGRID + 1;
const nz = (z1 - z0) / HGRID + 1;
const spots = Array.from({ length: nx * nz }, (_, i) => ({ lat: ORIGIN.lat - (z0 + Math.floor(i / nx) * HGRID) / M, lon: ORIGIN.lon + (x0 + (i % nx) * HGRID) / (M * cos) }));
const h = [];
for (let i = 0; i < spots.length; i += 100) {
  const part = spots.slice(i, i + 100);
  const ask = () => fetch(`https://api.open-meteo.com/v1/elevation?latitude=${part.map((s) => s.lat.toFixed(5))}&longitude=${part.map((s) => s.lon.toFixed(5))}`, { headers: AGENT });
  let r = await ask();
  if (r.status === 429) {
    console.log("Open-Meteo wants a minute's rest…");
    await new Promise((done) => setTimeout(done, 61_000));
    r = await ask();
  }
  if (!r.ok) throw new Error(`Open-Meteo answered ${r.status}`);
  h.push(...(await r.json()).elevation);
}
const low = Math.min(...h);
const data = { credit: "Map data © OpenStreetMap contributors (ODbL). Heights: Copernicus DEM GLO-90 via Open-Meteo.", border, buildings, roads, fields, gates, ground: { x0, z0, step: HGRID, nx, nz, low, h: h.map((v) => Math.round(v - low)) } };
await writeFile(new URL("../shared/campus/map.json", import.meta.url), JSON.stringify(data));
console.log(`${buildings.length} buildings, ${roads.length} roads, ${fields.length} fields, ${gates.length} gates, ${nx}x${nz} heights from ${low} to ${Math.max(...h)} m`);
