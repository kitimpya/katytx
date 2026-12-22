import { createElement } from "react";
import { ICONS } from "./icon-data";
export const ICON_NAMES = Object.keys(ICONS);
/** Bold icon by name. The list is made by "npm run icons". */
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
      {(ICONS[name ?? ""] ?? ICONS.Store).map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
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
  "family-fun": "Family fun",
  "farmers-markets": "Farmers market",
};
