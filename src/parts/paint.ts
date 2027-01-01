import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace } from "three";
import { dice } from "../../shared/plan.ts";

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

/** A picture and its cut-out shape, apart, so the edges don't go dark from far away. */
function cutout(w: number, h: number, back: string, draw: (c: CanvasRenderingContext2D, ink: (color: string) => string) => void) {
  const color = sheet(w, h, (c) => { c.fillStyle = back; c.fillRect(0, 0, w, h); draw(c, (v) => v); });
  const shape = sheet(w, h, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); draw(c, () => "#fff"); });
  shape.colorSpace = NoColorSpace;
  return { color, shape };
}
/** A spray of small leaves on their twigs. */
export const leafage = () =>
  cutout(512, 512, "#a8b890", (c, ink) => {
    const roll = dice(23);
    for (let i = 0; i < 760; i++) {
      const [a, d] = [roll() * 6.3, Math.sqrt(roll()) * 226];
      c.save();
      c.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d);
      c.rotate(a + (roll() - 0.5) * 2.2);
      c.fillStyle = ink(`hsl(${72 + roll() * 30} ${22 + roll() * 18}% ${50 + roll() * 38}%)`);
      c.beginPath();
      c.ellipse(0, 0, 11 + roll() * 9, 5 + roll() * 4.5, 0, 0, 7);
      c.fill();
      c.restore();
    }
  });
/** A palm leaf: narrow blades on both sides of a stalk. The stalk starts at the bottom. */
export const frond = () =>
  cutout(256, 512, "#b2be92", (c, ink) => {
    const roll = dice(31);
    c.lineCap = "round";
    for (let i = 0; i < 46; i++)
      for (const side of [-1, 1]) {
        const y = 500 - i * 10.6;
        const long = 118 * Math.sin(Math.min(1, 0.3 + (i / 46) * 1.5) * 1.57) * (i > 34 ? 1 - (i - 34) * 0.055 : 1);
        c.strokeStyle = ink(`hsl(${74 + roll() * 22} ${24 + roll() * 14}% ${56 + roll() * 30}%)`);
        c.lineWidth = 6.5;
        c.beginPath();
        c.moveTo(128, y);
        c.quadraticCurveTo(128 + side * long * 0.6, y - 18, 128 + side * long, y - 26 - roll() * 10);
        c.stroke();
      }
    c.strokeStyle = ink("#d8dcae");
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(128, 512);
    c.lineTo(128, 14);
    c.stroke();
  });
export const bark = () => {
  const roll = dice(37);
  const t = sheet(128, 256, (c) => {
    c.fillStyle = "#c9c4bc";
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `hsl(28 14% ${28 + roll() * 60}% / .3)`;
      c.fillRect(roll() * 128, roll() * 256, 1 + roll() * 3, 8 + roll() * 34);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};

/**
 * Everything the college blocks are made of, in one picture. From the top: a storey of plaster with rain marks,
 * the mouldy edge of a slab, plain concrete, and two windows. Sideways it repeats every 8 metres.
 */
export const SKIN = { wall: [0.626, 0.999], edge: [0.51, 0.615], plain: [0.39, 0.485], windows: [[0.004, 0.246], [0.254, 0.496], [0.504, 0.746], [0.754, 0.996]], glass: [0.004, 0.365] };
export const concrete = () => {
  const roll = dice(53);
  const t = sheet(2048, 1024, (c) => {
    c.fillStyle = "#f3f1ec";
    c.fillRect(0, 0, 2048, 1024);
    const streak = (x: number, y: number, w: number, h: number, dark: number, hue = 45) => {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, `hsl(${hue} 5% 26% / ${dark})`);
      g.addColorStop(1, `hsl(${hue} 5% 26% / 0)`);
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    };
    // plaster: blotches, water running down from the slab above, dust at the bottom
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `hsl(${30 + roll() * 20} 14% ${roll() < 0.6 ? 42 : 96}% / ${0.025 + roll() * 0.05})`;
      c.beginPath();
      c.ellipse(roll() * 2048, roll() * 380, 20 + roll() * 110, 6 + roll() * 26, 0, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 300; i++) streak(roll() * 2048, 0, 2 + roll() * 16, 60 + roll() * 260, 0.03 + roll() * 0.06);
    for (let i = 0; i < 26; i++) streak(roll() * 2048, 0, 20 + roll() * 70, 120 + roll() * 230, 0.05 + roll() * 0.07);
    // slab edge: black mould that eats into the paint from above
    c.fillStyle = "#e4e0d8";
    c.fillRect(0, 386, 2048, 122);
    for (let i = 0; i < 2600; i++) {
      const y = 386 + roll() ** 2 * 122;
      c.fillStyle = `hsl(${35 + roll() * 25} 10% ${12 + roll() * 22}% / ${0.35 + roll() * 0.4})`;
      c.fillRect(roll() * 2048, y, 2 + roll() * 12, 2 + roll() * 9);
    }
    // plain concrete
    c.fillStyle = "#f1eee8";
    c.fillRect(0, 512, 2048, 128);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `hsl(34 12% ${roll() < 0.7 ? 38 : 98}% / ${0.03 + roll() * 0.09})`;
      c.fillRect(roll() * 2048, 512 + roll() * 124, 3 + roll() * 40, 2 + roll() * 12);
    }
    // windows: a brown steel frame, bars, dark glass, sometimes a curtain
    for (let k = 0; k < 4; k++) {
      const x = k * 512;
      c.fillStyle = "#cfc5b2";
      c.fillRect(x, 640, 512, 384);
      const glass = c.createLinearGradient(x, 650, x + 460, 1010);
      glass.addColorStop(0, "#2b3233");
      glass.addColorStop(0.5, k % 2 ? "#4c5653" : "#1d2325");
      glass.addColorStop(1, "#14191b");
      c.fillStyle = glass;
      c.fillRect(x + 18, 656, 476, 352);
      if (k % 2) for (let i = 0; i < 26; i++) {
        c.fillStyle = `hsl(40 14% ${46 + (i % 3) * 9}% / .55)`;
        c.fillRect(x + 24 + i * 9 + (k > 1 ? 230 : 0), 660, 9, 344);
      }
      c.fillStyle = "#17191a";
      for (let i = 1; i < 6; i++) c.fillRect(x + 18, 656 + i * 59, 476, 4);
      c.fillStyle = "#94785a";
      for (const [a, b, w, h] of [[10, 648, 492, 14], [10, 1000, 492, 14], [10, 648, 14, 366], [488, 648, 14, 366], [246, 648, 20, 366], [128, 648, 8, 366], [372, 648, 8, 366]]) c.fillRect(x + a, b, w, h);
    }
  });
  t.wrapS = RepeatWrapping;
  return t;
};
/** Loose gravel and tar, multiplied over roads and the parking. */
export const gravel = () => {
  const roll = dice(61);
  const t = sheet(512, 512, (c) => {
    c.fillStyle = "#d9d9d9";
    c.fillRect(0, 0, 512, 512);
    // worn patches without an edge
    for (let i = 0; i < 16; i++) {
      const [x, y, r] = [90 + roll() * 332, 90 + roll() * 332, 40 + roll() * 50];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const l = roll() < 0.5 ? 50 : 98;
      g.addColorStop(0, `hsl(30 8% ${l}% / .13)`);
      g.addColorStop(1, `hsl(30 8% ${l}% / 0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = `hsl(32 7% ${50 + roll() * 50}% / .4)`;
      c.fillRect(roll() * 512, roll() * 512, 1 + roll(), 1 + roll());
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
/** The wide white band over the open stage, 18.4 by 3 metres, with red letters. */
export const stageSign = () =>
  board(1840, 300, "#f1f1ee", (c) => {
    c.fillStyle = "rgb(120 124 128 / .35)";
    for (let x = 230; x < 1840; x += 230) c.fillRect(x, 0, 2, 300);
    c.fillStyle = "#c63a28";
    c.font = `800 37px ${TEXT}`;
    c.fillText("SINHGAD TECHNICAL EDUCATION SOCIETY'S", 920, 128);
    c.font = `900 98px ${TEXT}`;
    c.fillText("SINHGAD CULTURAL CENTER", 920, 218, 1480);
  });
/** Arched aluminum fascia cladding with crisp vertical panel joints. */
export const stageFascia = () =>
  board(1960, 200, "#eceeee", (c) => {
    const roll = dice(223);
    const g = c.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, "rgb(255 255 255 / .12)");
    g.addColorStop(1, "rgb(30 34 38 / .12)");
    c.fillStyle = g;
    c.fillRect(0, 0, 1960, 200);
    for (let x = 0; x < 1960; x += 140) {
      c.fillStyle = `rgb(255 255 255 / ${roll() * 0.05})`;
      c.fillRect(x, 0, 140, 200);
      c.fillStyle = "rgb(52 56 62 / .28)";
      c.fillRect(x, 0, 2, 200);
    }
  });
/** Large weathered sandstone/concrete paving slabs for the Cultural Center amphitheatre plaza. */
export const plazaSlabs = () => {
  const roll = dice(233);
  const t = sheet(512, 512, (c) => {
    c.fillStyle = "#625c4e";
    c.fillRect(0, 0, 512, 512);
    const s = 128;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const l = (roll() - 0.5) * 9;
      c.fillStyle = `hsl(${38 + (roll() - 0.5) * 10} ${14 + roll() * 8}% ${68 + l}%)`;
      c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      for (let i = 0; i < 40; i++) {
        c.fillStyle = `hsl(${34 + roll() * 20} ${10 + roll() * 14}% ${roll() < 0.5 ? 36 : 84}% / ${0.06 + roll() * 0.1})`;
        c.beginPath();
        c.ellipse(x * s + 6 + roll() * (s - 12), y * s + 6 + roll() * (s - 12), 4 + roll() * 18, 2 + roll() * 10, roll() * 3, 0, 7);
        c.fill();
      }
      // slight mossy wear near joints
      for (let i = 0; i < 12; i++) {
        c.fillStyle = `hsl(${70 + roll() * 25} 18% 30% / ${0.08 + roll() * 0.14})`;
        const edge = i % 4;
        c.fillRect(edge < 2 ? x * s + 2 + roll() * (s - 10) : edge === 2 ? x * s + 2 : (x + 1) * s - 9, edge >= 2 ? y * s + 2 + roll() * (s - 10) : edge === 0 ? y * s + 2 : (y + 1) * s - 9, 7, 7);
      }
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};
export const gateBoard = () =>
  board(2048, 242, "#efece4", (c) => {
    c.fillStyle = BLUE;
    c.font = `800 128px ${TEXT}`;
    c.fillText("SINHGAD INSTITUTES", 1024, 92);
    c.font = `700 56px ${TEXT}`;
    c.fillText("VADGAON CAMPUS", 1024, 198);
  });
/** A plain painted board with lines of text: [text, size, y]. */
export const plate = (w: number, h: number, back: string, ink: string, lines: [text: string, size: number, y: number][]) =>
  board(w, h, back, (c) => {
    c.fillStyle = ink;
    for (const [text, size, y] of lines) {
      c.font = `800 ${size}px ${TEXT}`;
      c.fillText(text, w / 2, y, w - 40);
    }
  });
/** A rolling shutter: grey slats, a little dirt, a lock at the bottom. */
export const shutter = () =>
  sheet(128, 512, (c) => {
    for (let y = 0; y < 512; y += 16) {
      const g = c.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, "#a9b0b4");
      g.addColorStop(0.6, "#858d92");
      g.addColorStop(1, "#565d62");
      c.fillStyle = g;
      c.fillRect(0, y, 128, 16);
    }
    const dirt = c.createLinearGradient(0, 380, 0, 512);
    dirt.addColorStop(0, "rgb(90 70 50 / 0)");
    dirt.addColorStop(1, "rgb(90 70 50 / .4)");
    c.fillStyle = dirt;
    c.fillRect(0, 380, 128, 132);
    c.fillStyle = "#33383b";
    c.fillRect(56, 488, 16, 14);
  });
/** Red and white stripes of an awning. */
export const stripes = (color = "#c0322b") =>
  sheet(256, 32, (c) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#efe9de" : color;
      c.fillRect(i * 16, 0, 16, 32);
    }
  });
/** Blocks with a hole in the middle, four by four. */
export const pierced = () => {
  const t = sheet(128, 128, (c) => {
    c.fillStyle = "#83888c";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [(i % 4) * 32, Math.floor(i / 4) * 32];
      c.fillStyle = "#6a6f73";
      c.fillRect(x, y, 32, 2);
      c.fillRect(x, y, 2, 32);
      c.fillStyle = "#1f2224";
      c.fillRect(x + 9, y + 9, 15, 15);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};
/** Big letters on a roof, with nothing between them. */
export const letters = () => {
  const el = document.createElement("canvas");
  [el.width, el.height] = [1024, 640];
  const c = el.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#e4572b";
  c.font = `900 250px ${TEXT}`;
  c.fillText("SINHGAD", 512, 190, 1000);
  c.font = `900 170px ${TEXT}`;
  c.fillText("INSTITUTES", 512, 470, 900);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** A wall of rough black stones with pale joints. */
export const masonry = () => {
  const roll = dice(131);
  const t = sheet(512, 256, (c) => {
    c.fillStyle = "#b5ab9b";
    c.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 13; x++) {
      const [px, py] = [x * 42 + (y % 2) * 20 + roll() * 6, y * 32 + 2];
      c.fillStyle = `hsl(28 ${6 + roll() * 9}% ${27 + roll() * 20}%)`;
      c.beginPath();
      c.roundRect(px, py, 34 + roll() * 6, 26 + roll() * 3, 8);
      c.fill();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};
/** Grey flagstones, all sizes, with a few painted lines of a court. */
export const flagstones = (w: number, d: number) => {
  const roll = dice(173);
  const k = 56;
  return sheet(w * k, d * k, (c) => {
    c.fillStyle = "#6f6a60";
    c.fillRect(0, 0, w * k, d * k);
    for (let y = 0; y < d * k; y += 34) for (let x = -roll() * 40; x < w * k; ) {
      const long = 34 + roll() * 46;
      c.fillStyle = `hsl(${36 + roll() * 14} ${6 + roll() * 6}% ${50 + roll() * 15}%)`;
      c.fillRect(x + 1.5, y + 1.5, long - 3, 31);
      x += long;
    }
    const line = (color: string, x: number, y: number, a: number, b: number) => { c.strokeStyle = color; c.lineWidth = 5; c.strokeRect(x * k, y * k, a * k, b * k); };
    line("#7d9ba0", 1.6, 2.4, w - 3.2, d - 4.8);
    line("#7d9ba0", 2.3, 2.4, w - 4.6, d - 4.8);
    line("#a0574c", 2.3, d / 2 - 2, w - 4.6, 4);
  });
};

/** Dirty sheets of plastic in steel frames: the wall of the canteen. One picture is three sheets wide. */
export const sheets = () => {
  const roll = dice(311);
  const t = sheet(512, 512, (c) => {
    c.fillStyle = "#a99f8c";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const [x, y, w] = [roll() * 512, roll() * 512, 20 + roll() * 70];
      const g = c.createRadialGradient(x, y, 0, x, y, w);
      g.addColorStop(0, `rgb(${roll() < 0.5 ? "92 80 62" : "206 198 180"} / .16)`);
      g.addColorStop(1, "rgb(120 110 90 / 0)");
      c.fillStyle = g;
      c.fillRect(x - w, y - w, w * 2, w * 2);
    }
    const low = c.createLinearGradient(0, 300, 0, 512);
    low.addColorStop(0, "rgb(70 56 40 / 0)");
    low.addColorStop(1, "rgb(70 56 40 / .4)");
    c.fillStyle = low;
    c.fillRect(0, 300, 512, 212);
    c.fillStyle = "#77736b";
    for (const x of [0, 171, 341]) c.fillRect(x, 0, 7, 512);
    for (const y of [0, 150, 300, 440]) c.fillRect(0, y, 512, 6);
  });
  t.wrapS = RepeatWrapping;
  return t;
};

/** Dark round stones set in pale cement, like honeycomb: the tower at C3 and the high walls. */
export const honeycomb = () => {
  const roll = dice(419);
  const t = sheet(512, 512, (c) => {
    c.fillStyle = "#8d877d";
    c.fillRect(0, 0, 512, 512);
    const [w, h] = [512 / 8, 512 / 10];
    for (let j = -1; j < 11; j++) for (let i = -1; i < 9; i++) {
      const [x, y] = [(i + (j & 1 ? 0.5 : 0)) * w + w / 2, j * h + h / 2];
      const shade = ((i + 8) % 8) * 31 + ((j + 10) % 10) * 17;
      c.beginPath();
      for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin((k * Math.PI) / 3) * 26, y + Math.cos((k * Math.PI) / 3) * 27);
      c.closePath();
      c.fillStyle = `hsl(26 ${6 + (shade % 7)}% ${25 + (shade % 13)}%)`;
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = "#b5aea2";
      c.stroke();
    }
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgb(0 0 0 / ${roll() * 0.12})`; c.fillRect(roll() * 512, roll() * 512, 6, 6); }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};
/** Bright shapes on the wall below the College of Architecture. Our own picture: the photo only shows that it is colourful. */
export const mural = () => {
  const roll = dice(97);
  return sheet(1024, 192, (c) => {
    c.fillStyle = "#9d9a90";
    c.fillRect(0, 0, 1024, 192);
    const hues = ["#2f7fb8", "#e07b2f", "#d8b13a", "#3b9c86", "#b43a4a", "#ece7da", "#5c4b9b"];
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [roll() * 1024, roll() * 192, 14 + roll() * 44];
      c.fillStyle = hues[Math.floor(roll() * hues.length)];
      c.beginPath();
      if (i % 3) for (let k = 0; k < 3; k++) c.lineTo(x + Math.sin(k * 2.1 + i) * r, y + Math.cos(k * 2.1 + i) * r);
      else c.arc(x, y, r * 0.55, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgb(110 104 92 / ${roll() * 0.5})`; c.fillRect(roll() * 1024, roll() * 192, 4 + roll() * 14, 3 + roll() * 6); }
  });
};
/** The lion of the Spring Fest, painted on teal bricks. Drawn from scratch after the photo of the wall. */
export const lion = () => {
  const roll = dice(613);
  return sheet(1536, 768, (c) => {
    c.fillStyle = "#14191d";
    c.fillRect(0, 0, 1536, 768);
    // bricks at the edges, with a ragged hole in the middle
    for (let y = 0; y < 16; y++) for (let x = -1; x < 17; x++) {
      const [px, py] = [x * 96 + (y % 2) * 48, y * 48];
      const far = Math.hypot((px + 48 - 860) / 620, (py + 24 - 384) / 330);
      if (far < 0.86 + roll() * 0.16) continue;
      c.fillStyle = `hsl(188 ${52 + roll() * 14}% ${23 + roll() * 7}%)`;
      c.fillRect(px + 3, py + 3, 90, 42);
    }
    const poly = (color: string, ...p: number[]) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
    const [X, Y] = [400, 380];
    // the mane: long splinters around the face, blue and teal below, orange above
    const [cool, warm] = [["#1f5f8a", "#2f9aa3", "#14455f", "#5a7fc0", "#1a7a78"], ["#d8702c", "#e8a24c", "#b84a2c", "#7a5aa0", "#f0c48a"]];
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + ring * 0.1;
      const [out, wide] = [(300 - ring * 52) * (Math.cos(a) < -0.6 ? 0.86 : 1) + roll() * 26, 0.12];
      const low = Math.cos(a) > 0.1 || roll() < 0.25;
      const at = (t: number, r: number) => [X + Math.sin(t) * r * 0.82, Y + Math.cos(t) * r];
      poly((low ? cool : warm)[Math.floor(roll() * 5)], ...at(a, 60), ...at(a - wide, out * 0.66), ...at(a, out), ...at(a + wide, out * 0.66));
    }
    for (const s of [-1, 1]) {
      const p = (color: string, ...q: number[]) => poly(color, ...q.map((v, i) => (i % 2 ? Y + v : X + s * v)));
      p("#c65f2a", 70, -150, 128, -222, 158, -120);
      p("#f0c79a", 88, -148, 122, -196, 140, -128);
      p("#e59a4e", 0, -170, 92, -150, 118, -40, 0, -40);
      p("#f3c98f", 0, -150, 44, -120, 26, -20, 0, 10);
      p("#d27a35", 118, -40, 128, 50, 62, 122, 50, 20);
      p("#f4dcc0", 0, 20, 50, 20, 84, 92, 40, 150, 0, 130);
      p("#b9552a", 24, -62, 96, -74, 104, -56, 34, -42);
      p("#fbf4e2", 32, -44, 62, -58, 86, -44, 60, -30);
      p("#1a1614", 50, -50, 64, -52, 66, -36, 52, -34);
      p("#efe3d2", 0, 130, 40, 150, 26, 212, 0, 232);
      p("#ffffff", 40, 88, 128, 72, 128, 75, 40, 92);
    }
    poly("#2a2322", X - 44, Y + 30, X + 44, Y + 30, X + 16, Y + 74, X, Y + 82, X - 16, Y + 74);
    poly("#2a2322", X - 4, Y + 80, X + 4, Y + 80, X + 4, Y + 106, X + 46, Y + 122, X + 40, Y + 130, X, Y + 114, X - 40, Y + 130, X - 46, Y + 122, X - 4, Y + 106);
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.font = `900 84px ${TEXT}`;
    c.fillStyle = "#c8352b";
    c.fillText("SINHGAD", 800, 190, 420);
    c.font = `900 190px ${TEXT}`;
    "SPRING".split("").forEach((l, i) => { c.fillStyle = ["#2f8fc0", "#e8b43a", "#d9603a", "#6cc0b0", "#e9e2d2", "#7f6bc0"][i]; c.fillText(l, 730 + i * 108 - (i > 3 ? 54 : 0), 372, 118); });
    c.font = `italic 700 180px ${TEXT}`;
    c.fillStyle = "#e58ba0";
    c.fillText("Fest", 860, 560, 420);
  });
};
