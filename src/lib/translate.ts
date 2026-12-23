/** Looks up Spanish text. "#" in the word list stands for any number, so "24 places" finds "# places". */
export type Words = Record<string, string>;
const NUM = /\d+(?:[.,:]\d+)*/g,
  MONTHS: Record<string, string> = {
    January: "enero",
    February: "febrero",
    March: "marzo",
    April: "abril",
    May: "mayo",
    June: "junio",
    July: "julio",
    August: "agosto",
    September: "septiembre",
    October: "octubre",
    November: "noviembre",
    December: "diciembre",
    Jan: "ene",
    Feb: "feb",
    Mar: "mar",
    Apr: "abr",
    Jun: "jun",
    Jul: "jul",
    Aug: "ago",
    Sep: "sep",
    Oct: "oct",
    Nov: "nov",
    Dec: "dic",
  },
  DAYS: Record<string, string> = {
    Monday: "lunes",
    Tuesday: "martes",
    Wednesday: "miércoles",
    Thursday: "jueves",
    Friday: "viernes",
    Saturday: "sábado",
    Sunday: "domingo",
    Mon: "lun",
    Tue: "mar",
    Wed: "mié",
    Thu: "jue",
    Fri: "vie",
    Sat: "sáb",
    Sun: "dom",
  },
  D = Object.keys(DAYS).join("|"),
  M = Object.keys(MONTHS).join("|"),
  DATE = new RegExp(`^(?:(${D}),? )?(${M}) (\\d{1,2})(?:, (\\d{4}))?(.*)$`),
  MONTH_YEAR = new RegExp(`^(${M})(?: (\\d{4}))?$`);
export function translate(text: string, words: Words): string | null {
  const core = text.trim();
  if (!core || !/[A-Za-z]/.test(core)) return null;
  const put = (s: string) => text.replace(core, () => s);
  if (Object.hasOwn(words, core)) return put(words[core]);
  const flat = core.replace(/\s+/g, " "),
    key = flat.replace(NUM, "#");
  if (Object.hasOwn(words, flat)) return put(words[flat]);
  if (Object.hasOwn(words, key)) {
    const n = flat.match(NUM) ?? [];
    let i = 0;
    return put(words[key].replace(/#/g, () => n[i++] ?? ""));
  }
  const d = flat.match(DATE);
  if (d && !/[A-Za-z]{3}/.test(d[5].replace(/\b(AM|PM|CST|CDT|to)\b/g, "")))
    return put(
      `${d[1] ? DAYS[d[1]] + ", " : ""}${d[3]} de ${MONTHS[d[2]]}${d[4] ? ` de ${d[4]}` : ""}${d[5].replace(/ to /g, " a ")}`,
    );
  const m = flat.match(MONTH_YEAR);
  if (m) return put(`${MONTHS[m[1]]}${m[2] ? ` de ${m[2]}` : ""}`);
  if (Object.hasOwn(DAYS, flat)) return put(DAYS[flat]);
  return byPattern(flat, words, put);
}
const NEAR: Record<string, string> = {
  Neighborhoods: "Vecindarios",
  "Parks and things to do": "Parques y actividades",
  Businesses: "Negocios",
};
/** Repeated shapes, such as "Save Central Green Park" or "Dentists in Katy, Texas". */
function byPattern(s: string, words: Words, put: (s: string) => string): string | null {
  const w = (x: string) => (Object.hasOwn(words, x) ? words[x] : null);
  let m = s.match(/^Save (.+)$/);
  if (m) return put(`Guardar ${m[1]}`);
  m = s.match(/^More (.+)$/);
  if (m && w(m[1])) return put(`Más: ${w(m[1])}`);
  m = s.match(/^(.+), ([\d.]+ mi)$/);
  if (m && w(m[1])) return put(`${w(m[1])}, ${m[2]}`);
  m = s.match(/^, ([\d.]+) mi away$/);
  if (m) return put(`, a ${m[1]} mi`);
  m = s.match(/^(.+?)( Restaurants)? in Katy, Texas( \d{5}\.)?$/);
  if (m && w(m[1])) return put(`${m[2] ? "Restaurantes: " : ""}${w(m[1])} en Katy, Texas${m[3] ?? ""}`);
  m = s.match(/^(.+), (PNG|SVG) file$/);
  if (m && w(m[1])) return put(`${w(m[1])}, archivo ${m[2]}`);
  m = s.match(/^(.+) neighborhood guide$/);
  if (m) return put(`Guía del vecindario ${m[1]}`);
  m = s.match(/^All businesses in (.+)$/);
  if (m) return put(`Todos los negocios en ${m[1]}`);
  m = s.match(/^All (.+?)( Restaurants)? in Katy, Texas$/);
  if (m && w(m[1])) return put(`Ver todo: ${w(m[1])} en Katy, Texas`);
  m = s.match(/^Grades (.+)$/);
  if (m) return put(`Grados ${m[1]}`);
  m = s.match(/^(Neighborhoods|Parks and things to do|Businesses) near (.+)$/);
  if (m) return put(`${NEAR[m[1]]} cerca de ${m[2]}`);
  m = s.match(/^(.+), ([\d.]+) miles$/);
  if (m) return put(`${w(m[1]) ?? m[1]}, ${m[2]} millas`);
  const parts = s.split(", ");
  if (parts.length > 1 && parts.every((x) => w(x))) return put(parts.map((x) => w(x)).join(", "));
  return null;
}
