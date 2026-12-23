/** The badge pictures are drawn by scripts/brand/badges.py. Sizes are their width and height in pixels. */
export const COLORS = [
  { k: "white", l: "White" },
  { k: "cream", l: "Cream" },
  { k: "dark", l: "Dark" },
  { k: "red", l: "Red" },
] as const;
export type Design = { k: string; l: string; d: string; w: number; h: number; alt: string };
const on = (t: string) => `${t} on Explore Katy TX`;
/** Any business with a published listing can use these. */
export const OPEN: Design[] = [
  { k: "listed", l: "Listed on", d: "Works anywhere on your site.", w: 244, h: 64, alt: on("Listed") },
  { k: "find-us", l: "Find us on", d: "Good for contact pages.", w: 244, h: 64, alt: on("Find us") },
  {
    k: "reviews",
    l: "Read our reviews",
    d: "Sends people to your reviews.",
    w: 244,
    h: 64,
    alt: on("Read our reviews"),
  },
  { k: "compact", l: "Compact", d: "One slim line for footers.", w: 196, h: 36, alt: on("Listed") },
  { k: "seal", l: "Round seal", d: "Good for sidebars and about pages.", w: 136, h: 136, alt: on("Listed") },
];
/** Only administrators give these. `rule` is what the business has to meet, and it is shown to the public. */
export const AWARDS: (Design & { icon: string; rule: string })[] = [
  {
    k: "verified",
    l: "Verified business",
    icon: "BadgeCheck",
    d: "We checked it.",
    rule: "We confirmed the name, address and phone number with the business.",
    w: 236,
    h: 64,
    alt: on("Verified business"),
  },
  {
    k: "top-rated",
    l: "Top rated",
    icon: "Trophy",
    d: "Strong reviews.",
    rule: "An average of 4.5 stars or more from at least 10 approved reviews on this site.",
    w: 214,
    h: 64,
    alt: on("Top rated"),
  },
  {
    k: "local-favorite",
    l: "Local favorite",
    icon: "Heart",
    d: "Saved and recommended.",
    rule: "One of the places in its category that our visitors save and review the most.",
    w: 214,
    h: 64,
    alt: on("Local favorite"),
  },
  {
    k: "community-partner",
    l: "Community partner",
    icon: "Handshake",
    d: "Gives back to Katy.",
    rule: "Supports a Katy school, charity, team or public event, and showed us how.",
    w: 257,
    h: 64,
    alt: on("Community partner"),
  },
  {
    k: "new-in-katy",
    l: "New in Katy",
    icon: "Sparkles",
    d: "Just opened.",
    rule: "Opened in Greater Katy within the last 12 months.",
    w: 214,
    h: 64,
    alt: on("New in Katy"),
  },
  {
    k: "editors-pick",
    l: "Editor’s pick",
    icon: "Award",
    d: "Chosen by us.",
    rule: "Chosen by our editors for something it does especially well. It cannot be bought.",
    w: 214,
    h: 64,
    alt: on("Editor’s pick"),
  },
  {
    k: "featured",
    l: "Featured business",
    icon: "Star",
    d: "On our homepage.",
    rule: "Has a featured place on our homepage. This one can be part of a paid plan.",
    w: 245,
    h: 64,
    alt: on("Featured business"),
  },
];
export const AWARD = Object.fromEntries(AWARDS.map((a) => [a.k, a]));
export type Held = { badge: string; expires_on: string | null };
/** Badges a business holds today. A listing marked verified or featured has that badge too. */
export function held(b: { verified: boolean; featured: boolean; business_badges?: Held[] | null }, today: string) {
  const rows = b.business_badges ?? [],
    over = (k: string) => rows.some((r) => r.badge === k && r.expires_on && r.expires_on < today),
    has = new Set(rows.filter((r) => !r.expires_on || r.expires_on >= today).map((r) => r.badge));
  if (b.verified && !over("verified")) has.add("verified");
  if (b.featured && !over("featured")) has.add("featured");
  return AWARDS.filter((a) => has.has(a.k));
}
