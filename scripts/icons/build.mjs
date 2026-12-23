// Builds the site's icons: npm run icons
// Lucide and Lucide Lab (ISC license) plus four icons drawn for this site on the same 24 x 24 grid.
// Writes public/icons.svg and src/components/site/icon-data.ts (used by pages) and public/map-icons/* (used by the map).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const CATS = JSON.parse(readFileSync(new URL("./categories.json", import.meta.url))),
  EXTRA =
    "Camera LayoutGrid Megaphone Compass Phone Church Dumbbell Pizza ShoppingBag ShoppingCart Route Fuel PartyPopper Ghost TreePine Users Globe Library Wrench Stethoscope Scissors BookOpen BadgeDollarSign Eye Pencil MessageSquare ChartColumn ShieldCheck Building2 Tag Star Baby Umbrella School Truck Award Trophy Heart Handshake Sparkles Star BadgeCheck MapPin Map Trees FerrisWheel GraduationCap CalendarDays Briefcase CloudSun Plane Clock Library Ticket Clapperboard House Droplets Waves Landmark ToyBrick Bowling LockKeyhole LandPlot Carrot Hotel Car Moon Sparkles Flower2 Siren Shield Music Mail Newspaper Star CircleDot Smile".split(
      " ",
    ),
  OWN = {
    Taco: [
      ["path", { d: "M2.5 18.500a9.500 9.500 0 0 1 19 0 .500.500 0 0 1-.500.500H3a.500.500 0 0 1-.500-.500Z" }],
      [
        "path",
        {
          d: "M4.500 12.200a2.900 2.900 0 0 1 3.100-4.600 3.200 3.200 0 0 1 4.700-2.100 3.200 3.200 0 0 1 4.800 2.200 2.900 2.900 0 0 1 2.500 4.600",
        },
      ],
      ["path", { d: "M9 15h.01" }],
      ["path", { d: "M12.500 13h.01" }],
      ["path", { d: "M15.500 15.500h.01" }],
    ],
    Tooth: [
      [
        "path",
        {
          d: "M12 5.500C10.500 4.500 9 4 7.500 4 5 4 3.500 6 3.500 8.500c0 2 .8 3.200 1.300 5.200.6 2.500.7 6.300 2.700 6.300 2.300 0 1.500-5.500 4.500-5.500s2.200 5.500 4.500 5.500c2 0 2.100-3.800 2.700-6.300.5-2 1.300-3.200 1.300-5.200C20.500 6 19 4 16.500 4c-1.500 0-3 .5-4.500 1.500Z",
        },
      ],
    ],
    Braces: [
      ["path", { d: "M2.500 7.500C5 6 8.500 5.500 12 5.500s7 .5 9.500 2c0 6-3.500 11-9.500 11s-9.500-5-9.500-11Z" }],
      ["path", { d: "M3.200 11.500c5.500 1.500 12.100 1.500 17.600 0" }],
      ["path", { d: "M8 6v11.500" }],
      ["path", { d: "M16 6v11.500" }],
      ["path", { d: "M12 5.500v13" }],
    ],
    NailPolish: [
      ["rect", { x: "6.5", y: "13", width: "11", height: "8.5", rx: "2.5" }],
      ["path", { d: "M9.500 10V5a2.500 2.500 0 0 1 5 0v5Z" }],
      ["path", { d: "M10 10v3" }],
      ["path", { d: "M14 10v3" }],
    ],
  };
const lab = JSON.parse(readFileSync("node_modules/@lucide/lab/icon-nodes.json", "utf8")),
  kebab = (s) =>
    s
      .replace(/([a-z])([A-Z])/g, "$1-$2")
      .replace(/([a-zA-Z])(\d)/g, "$1-$2")
      .toLowerCase();
const read = (file) => {
  const t = readFileSync(file, "utf8"),
    m = t.match(/__iconData = (\{[\s\S]*?\n?\});/),
    alias = t.match(/from '\.\/([\w-]+\.mjs)'/);
  if (m) return new Function(`return ${m[1]}`)().node;
  if (alias) return read(file.replace(/[^/]+$/, alias[1]));
  throw new Error("Cannot read " + file);
};
const node = (n) => {
  if (OWN[n]) return OWN[n];
  const f = `node_modules/lucide-react/dist/esm/icons/${kebab(n)}.mjs`;
  if (existsSync(f)) return read(f);
  if (lab[kebab(n)]) return lab[kebab(n)];
  throw new Error("No icon called " + n);
};
const names = [...new Set([...Object.values(CATS).flatMap((o) => Object.values(o)), ...EXTRA])].sort(),
  data = {};
for (const n of names)
  data[n] = node(n).map(([t, a]) => {
    const { key: _, ...r } = a;
    return [t, r];
  });
const inner = (n) =>
  data[n]
    .map(
      ([t, a]) =>
        `<${t} ${Object.entries(a)
          .map(([k, v]) => `${k}="${v}"`)
          .join(" ")}/>`,
    )
    .join("");
// Every icon in one file. Pages point to it, so the drawings are not repeated in each page.
const sheet = `<svg xmlns="http://www.w3.org/2000/svg">${names.map((n) => `<symbol id="${n}" viewBox="0 0 24 24">${inner(n)}</symbol>`).join("")}</svg>\n`;
writeFileSync("public/icons.svg", sheet);
writeFileSync(
  "src/components/site/icon-data.ts",
  `// Made by scripts/icons/build.mjs. Icons: Lucide and Lucide Lab (ISC license) and four of our own.\nexport const ICON_FILE = "/icons.svg?v=${createHash("sha256").update(sheet).digest("hex").slice(0, 8)}";\nexport const ICON_NAMES: string[] = ${JSON.stringify(names)};\n`,
);
rmSync("public/map-icons", { recursive: true, force: true });
mkdirSync("public/map-icons", { recursive: true });
// White bold glyphs for the map, in one picture.
const S = 20,
  COLS = 12;
for (const r of [1, 2]) {
  const meta = {},
    parts = names.map((n, i) => {
      const x = (i % COLS) * (S + 2),
        y = Math.floor(i / COLS) * (S + 2);
      meta[n] = { x: x * r, y: y * r, width: S * r, height: S * r, pixelRatio: r };
      return `<svg x="${x}" y="${y}" width="${S}" height="${S}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">${inner(n)}</svg>`;
    });
  const w = COLS * (S + 2),
    h = Math.ceil(names.length / COLS) * (S + 2),
    f = r === 1 ? "sprite" : "sprite@2x";
  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w * r}" height="${h * r}" viewBox="0 0 ${w} ${h}">${parts.join("")}</svg>`,
    ),
  )
    .png({ palette: true })
    .toFile(`public/map-icons/${f}.png`);
  writeFileSync(`public/map-icons/${f}.json`, JSON.stringify(meta));
}
// One ready-made pin for each category, for print, posts and other maps.
const COLOR = { restaurants: "#CF1820", shopping: "#6D3FC0", directory: "#17171A" };
for (const [s, o] of Object.entries(CATS))
  for (const [slug, n] of Object.entries(o))
    writeFileSync(
      `public/map-icons/${s}-${slug}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 58"><path fill="${COLOR[s]}" stroke="#fff" stroke-width="2" d="M24 1.500C11.600 1.500 1.500 11.500 1.500 23.800 1.500 38.500 24 56 24 56s22.500-17.500 22.500-32.200C46.500 11.500 36.400 1.500 24 1.500Z"/><g transform="translate(11 10.500) scale(1.083)" fill="none" stroke="#fff" stroke-width="2.750" stroke-linecap="round" stroke-linejoin="round">${inner(n)}</g></svg>\n`,
    );
execFileSync("npx", ["prettier", "--write", "src/components/site/icon-data.ts", "--log-level", "warn"]);
console.log(names.length, "icons,", Object.values(CATS).flatMap((o) => Object.keys(o)).length, "category pins");
