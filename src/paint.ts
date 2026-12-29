import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { dice } from "../shared/plan.ts";

/** Everything printed or painted in the room is drawn here, so there are no picture files. */

export const INK = "#2a1a14";
export const IVORY = "#f3ead6";
export const OXBLOOD = "#6d2320";
export const MUSTARD = "#e0a526";
const SIGN = '"Rozha One", serif';
const TEXT = '"Hanken Grotesk Variable", sans-serif';

function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const floor = () => {
  const roll = dice(7);
  const n = 12;
  const s = 1200 / n;
  const t = sheet(1200, 1200, (c) => {
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        const dark = (x + y) % 2;
        const l = (roll() - 0.5) * 5;
        c.fillStyle = dark ? `hsl(4 42% ${24 + l}%)` : `hsl(40 34% ${83 + l}%)`;
        c.fillRect(x * s, y * s, s, s);
        // marbling, and wear from a lot of shoes
        for (let i = 0; i < 26; i++) {
          c.fillStyle = dark ? `hsl(10 40% 55% / ${roll() * 0.12})` : `hsl(30 25% 45% / ${roll() * 0.13})`;
          c.beginPath();
          c.ellipse(x * s + roll() * s, y * s + roll() * s, 1 + roll() * 7, 0.6 + roll() * 2, roll() * 3, 0, 7);
          c.fill();
        }
        c.strokeStyle = "hsl(20 20% 18% / .45)";
        c.lineWidth = 2;
        c.strokeRect(x * s, y * s, s, s);
      }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(4, 10 / 6);
  return t;
};

export const planks = () => {
  const roll = dice(3);
  const t = sheet(512, 256, (c) => {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = `hsl(18 48% ${19 + roll() * 3}%)`;
      c.fillRect(i * 128, 0, 128, 256);
      for (let g = 0; g < 26; g++) {
        c.fillStyle = `hsl(20 50% ${10 + roll() * 22}% / .22)`;
        c.fillRect(i * 128 + roll() * 126, 0, 1 + roll() * 2, 256);
      }
      c.fillStyle = "#1d0d07";
      c.fillRect(i * 128, 0, 5, 256);
      c.fillStyle = "hsl(22 45% 34% / .6)";
      c.fillRect(i * 128 + 5, 0, 3, 256);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};

const frame = (c: CanvasRenderingContext2D, w: number, h: number, color: string) => {
  c.strokeStyle = color;
  c.lineWidth = 7;
  c.strokeRect(22, 22, w - 44, h - 44);
  c.lineWidth = 2;
  c.strokeRect(36, 36, w - 72, h - 72);
};

export const signboard = () =>
  sheet(2048, 384, (c) => {
    c.fillStyle = OXBLOOD;
    c.fillRect(0, 0, 2048, 384);
    frame(c, 2048, 384, MUSTARD);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `220px ${SIGN}`;
    c.fillStyle = "#35100e";
    c.fillText("Corner Table", 1032, 186);
    c.fillStyle = IVORY;
    c.fillText("Corner Table", 1024, 178);
    c.font = `600 44px ${TEXT}`;
    c.letterSpacing = "6px";
    c.fillStyle = MUSTARD;
    c.fillText("chai, bun maska and conversation", 1024, 314);
  });

export const notice = () =>
  sheet(768, 1024, (c) => {
    c.fillStyle = IVORY;
    c.fillRect(0, 0, 768, 1024);
    frame(c, 768, 1024, OXBLOOD);
    c.textAlign = "center";
    c.fillStyle = OXBLOOD;
    c.font = `128px ${SIGN}`;
    c.fillText("Notice", 384, 176);
    c.fillStyle = INK;
    c.font = `600 41px ${TEXT}`;
    ["No running. You can't anyway.", "", "No shouting. Only the", "tables near you can hear.", "", "One chair, one person.", "", "Sit as long as you like.", "", "Do not ask the cashier", "for the Wi-Fi password."].forEach((l, i) => c.fillText(l, 384, 290 + i * 60));
  });

export const menu = () =>
  sheet(768, 1024, (c) => {
    c.fillStyle = "#20352d";
    c.fillRect(0, 0, 768, 1024);
    frame(c, 768, 1024, "#c9b98f");
    c.fillStyle = IVORY;
    c.textAlign = "center";
    c.font = `116px ${SIGN}`;
    c.fillText("Today", 384, 170);
    c.font = `600 44px ${TEXT}`;
    [["Chai, cutting", "15"], ["Chai, full", "25"], ["Bun maska", "40"], ["Brun, toasted", "45"], ["Keema pav", "140"], ["Egg on toast", "80"], ["Mawa cake", "35"], ["Raspberry soda", "50"]].forEach(([a, b], i) => {
      const y = 280 + i * 84;
      c.textAlign = "left";
      c.fillText(a, 92, y);
      c.textAlign = "right";
      c.fillText(b, 676, y);
      c.fillStyle = "#c9b98f88";
      c.fillRect(92, y + 24, 584, 2);
      c.fillStyle = IVORY;
    });
  });

export const clockFace = () =>
  sheet(512, 512, (c) => {
    c.fillStyle = IVORY;
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = INK;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `68px ${SIGN}`;
    for (let i = 1; i <= 12; i++) c.fillText(String(i), 256 + Math.sin((i * Math.PI) / 6) * 186, 262 - Math.cos((i * Math.PI) / 6) * 186);
  });

/** The street outside: soft, bright, a little out of focus. */
export const street = () =>
  sheet(2048, 512, (c) => {
    const roll = dice(11);
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#bfe0ea");
    sky.addColorStop(0.7, "#fbeecb");
    c.fillStyle = sky;
    c.fillRect(0, 0, 2048, 512);
    c.filter = "blur(3px)";
    for (let x = -40; x < 2048; ) {
      const w = 120 + roll() * 150;
      const h = 190 + roll() * 170;
      c.fillStyle = ["#e9c9a0", "#dcb7a2", "#cfd3b4", "#e8d9b5", "#c4cfd0"][Math.floor(roll() * 5)];
      c.fillRect(x, 512 - h, w, h);
      c.fillStyle = "hsl(25 25% 40% / .45)";
      for (let wx = x + 22; wx < x + w - 26; wx += 42) for (let wy = 512 - h + 26; wy < 490; wy += 58) c.fillRect(wx, wy, 18, 30);
      x += w + 6;
    }
    c.filter = "blur(5px)";
    for (let i = 0; i < 130; i++) {
      const x = 90 + Math.floor(i / 26) * 440 + roll() * 190;
      c.fillStyle = `hsl(${95 + roll() * 30} 34% ${36 + roll() * 20}% / .8)`;
      c.beginPath();
      c.arc(x, 250 + roll() * 170, 16 + roll() * 30, 0, 7);
      c.fill();
    }
  });

export const softShadow = () =>
  sheet(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgb(20 8 4 / .62)");
    g.addColorStop(0.45, "rgb(20 8 4 / .34)");
    g.addColorStop(1, "rgb(20 8 4 / 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

/* ---------- outside ---------- */

/** One bay of a building: a window on one floor. White walls, so every building can have its own colour. */
export const facade = () => {
  const t = sheet(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "rgb(60 40 30 / .16)";
    c.fillRect(0, 238, 256, 18); // floor line
    c.fillRect(0, 0, 9, 256); // pillar
    c.fillRect(247, 0, 9, 256);
    c.fillStyle = "rgb(40 25 20 / .3)";
    c.fillRect(44, 48, 168, 22); // shade under the ledge
    c.fillStyle = "#f4f1ea";
    c.fillRect(48, 62, 160, 122);
    const glass = c.createLinearGradient(48, 62, 208, 184);
    glass.addColorStop(0, "#31444e");
    glass.addColorStop(0.55, "#5d7a86");
    glass.addColorStop(1, "#2b3b44");
    c.fillStyle = glass;
    for (const x of [56, 107, 158]) c.fillRect(x, 70, 43, 106);
    c.fillStyle = "#f4f1ea";
    c.fillRect(48, 104, 160, 6);
    c.fillStyle = "rgb(60 40 30 / .35)";
    c.fillRect(40, 184, 176, 9); // sill
    const rain = c.createLinearGradient(0, 193, 0, 238);
    rain.addColorStop(0, "rgb(70 50 40 / .14)");
    rain.addColorStop(1, "rgb(70 50 40 / 0)");
    c.fillStyle = rain;
    c.fillRect(48, 193, 160, 45);
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};

/** Specks of grass and grit, multiplied over the ground so it isn't flat up close. */
export const grit = () => {
  const roll = dice(5);
  const t = sheet(512, 512, (c) => {
    c.fillStyle = "#e6e6e6";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `hsl(${40 + roll() * 60} 14% ${62 + roll() * 38}% / .55)`;
      c.fillRect(roll() * 512, roll() * 512, 1 + roll() * 2, 2 + roll() * 5);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};

const BLUE = "#1f3f86";
const board = (w: number, h: number, back: string, draw: (c: CanvasRenderingContext2D) => void) =>
  sheet(w, h, (c) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c);
  });
export const nameBoard = (name: string, back?: string, side = false) =>
  board(side ? 648 : 2048, 256, back ?? "#d5dadd", (c) => {
    c.fillStyle = back ? "#fff" : BLUE;
    c.font = `800 ${side ? 84 : 136}px ${TEXT}`;
    const words = name.split(" ");
    if (side) [words.slice(0, 3), words.slice(3)].forEach((l, i) => c.fillText(l.join(" "), 324, 80 + i * 100, 600));
    else c.fillText(name, 1024, 134, 1940);
  });
export const boards = (code: string, depts: string[]) =>
  board(240 + 864 * depts.length, 192, "#c3cacc", (c) => {
    c.fillStyle = "#14234f";
    c.fillRect(0, 0, 210, 192);
    c.fillStyle = "#fff";
    c.font = `800 92px ${TEXT}`;
    c.fillText(code, 105, 100);
    c.fillStyle = "#14234f";
    depts.forEach((dept, i) => {
      const x = 657 + i * 864;
      if (i) c.fillRect(x - 436, 0, 6, 192);
      c.font = `750 46px ${TEXT}`;
      c.fillText("DEPARTMENT OF", x, 62);
      c.font = `750 56px ${TEXT}`;
      c.fillText(dept.toUpperCase(), x, 130, 820);
    });
  });
/** The big folding doors of the stage, with the name above them. */
export const stageDoor = () =>
  board(1440, 640, "#b4b8bd", (c) => {
    c.fillStyle = "#c0282a";
    c.font = `750 34px ${TEXT}`;
    c.fillText("SINHGAD TECHNICAL EDUCATION SOCIETY'S", 720, 40);
    c.font = `850 78px ${TEXT}`;
    c.fillText("SINHGAD CULTURAL CENTER", 720, 104);
    c.fillStyle = "#c5c8cc";
    c.fillRect(40, 170, 1360, 470);
    c.strokeStyle = "#33373b";
    c.lineWidth = 5;
    for (let i = 0; i <= 10; i++) c.strokeRect(40 + i * 136, 170, 0.1, 470);
    for (let i = 0; i <= 4; i++) c.strokeRect(40, 170 + i * 117, 1360, 0.1);
    c.lineWidth = 12;
    c.strokeRect(40, 170, 1360, 480);
    c.strokeRect(720, 170, 0.1, 470);
  });
export const gateBoard = () =>
  board(2048, 242, "#efece4", (c) => {
    c.fillStyle = BLUE;
    c.font = `800 128px ${TEXT}`;
    c.fillText("SINHGAD INSTITUTES", 1024, 92);
    c.font = `700 56px ${TEXT}`;
    c.fillText("VADGAON CAMPUS", 1024, 198);
  });
