import { ICON_FILE, ICON_NAMES } from "./icon-data";
export { ICON_NAMES };
const known = new Set(ICON_NAMES);
/** Bold icon by name. The drawings are in /icons.svg, made by "npm run icons". */
export function Icon({ name, className = "size-5" }: { name?: string | null; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <use href={`${ICON_FILE}#${name && known.has(name) ? name : "Store"}`} />
    </svg>
  );
}
export const KIND_ICON: Record<string, string> = {
  parks: "Trees",
  playgrounds: "ToyBrick",
  "splash-pads": "Droplets",
  "water-parks": "Waves",
  "movie-theaters": "Clapperboard",
  museums: "Landmark",
  bowling: "Bowling",
  "escape-rooms": "LockKeyhole",
  golf: "LandPlot",
  venues: "Trophy",
  skating: "CircleDot",
  "mini-golf": "LandPlot",
  bingo: "Ticket",
  "trampoline-parks": "ToyBrick",
  "go-karts": "Car",
  "pumpkin-patches": "Carrot",
  "family-fun": "FerrisWheel",
  "farmers-markets": "Carrot",
};
export const KIND_LABEL: Record<string, string> = {
  parks: "Park",
  playgrounds: "Playground",
  "splash-pads": "Water play",
  "water-parks": "Water park",
  "movie-theaters": "Movie theater",
  museums: "Museum or historic site",
  bowling: "Bowling",
  "escape-rooms": "Escape room",
  golf: "Golf",
  venues: "Arena or stadium",
  skating: "Skating rink",
  "mini-golf": "Mini golf",
  bingo: "Bingo hall",
  "trampoline-parks": "Trampoline park",
  "go-karts": "Go karts",
  "pumpkin-patches": "Pumpkin patch",
  "family-fun": "Family fun",
  "farmers-markets": "Farmers market",
};
