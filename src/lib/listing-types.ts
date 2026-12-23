/** The five ways to start a free listing. `cats` are category names from the web address; null means everything not named elsewhere. */
export type ListingType = {
  k: string;
  icon: string;
  name: string;
  text: string;
  cta: string;
  h1: string;
  section: "restaurants" | "shopping" | "directory";
  cats?: string[];
  sample: string;
  services: string[];
};
const HOME = [
    "auto-repair",
    "car-dealers",
    "car-washes",
    "tire-shops",
    "car-rentals",
    "gas-stations",
    "plumbers",
    "electricians",
    "roofers",
    "hvac",
    "cleaning",
    "landscaping",
    "movers",
    "storage",
    "pool-services",
    "phone-repair",
  ],
  HEALTH = [
    "dentists",
    "orthodontists",
    "doctors",
    "hospitals",
    "urgent-care",
    "dermatologists",
    "pharmacies",
    "opticians",
    "gyms",
    "barbers",
    "hair-salons",
    "nail-salons",
    "spas",
    "veterinarians",
    "pet-groomers",
  ];
export const TYPES: ListingType[] = [
  {
    k: "restaurant",
    icon: "UtensilsCrossed",
    name: "Restaurant or café",
    text: "Restaurants, coffee shops, bakeries, bars and food trucks.",
    cta: "List my restaurant",
    h1: "List your restaurant",
    section: "restaurants",
    sample: "Family-run Tex-Mex on Mason Road",
    services: [
      "Dine-in",
      "Takeout",
      "Delivery",
      "Drive-through",
      "Outdoor seating",
      "Catering",
      "Kids menu",
      "Vegetarian options",
      "Reservations",
      "Private parties",
    ],
  },
  {
    k: "shop",
    icon: "ShoppingBag",
    name: "Shop or store",
    text: "Clothing, groceries, furniture, gifts, electronics and more.",
    cta: "List my shop",
    h1: "List your shop",
    section: "shopping",
    sample: "Handmade gifts and Texas goods",
    services: [
      "In-store shopping",
      "Curbside pickup",
      "Local delivery",
      "Online orders",
      "Gift cards",
      "Repairs",
      "Custom orders",
      "Returns accepted",
    ],
  },
  {
    k: "home-auto",
    icon: "Wrench",
    name: "Home or auto service",
    text: "Plumbers, roofers, cleaners, movers, mechanics and car washes.",
    cta: "List my service",
    h1: "List your home or auto service",
    section: "directory",
    cats: HOME,
    sample: "Same-day AC repair across Katy",
    services: [
      "Free estimates",
      "Emergency service",
      "Same-day service",
      "Weekend appointments",
      "Residential",
      "Commercial",
      "Repairs",
      "Installation",
      "Maintenance plans",
    ],
  },
  {
    k: "health-beauty",
    icon: "Stethoscope",
    name: "Health or beauty",
    text: "Dentists, clinics, gyms, salons, barbers, spas and vets.",
    cta: "List my practice",
    h1: "List your practice or salon",
    section: "directory",
    cats: HEALTH,
    sample: "Gentle dentistry for the whole family",
    services: [
      "New patients welcome",
      "Walk-ins welcome",
      "Online booking",
      "Evening hours",
      "Weekend hours",
      "Children welcome",
      "Free consultation",
      "Memberships",
    ],
  },
  {
    k: "other",
    icon: "Briefcase",
    name: "Something else",
    text: "Lawyers, agents, tutors, hotels, apartments, faith and community.",
    cta: "List my organization",
    h1: "List your business or organization",
    section: "directory",
    sample: "Piano lessons for all ages",
    services: [
      "Free consultation",
      "By appointment",
      "Online meetings",
      "Evening hours",
      "Weekend hours",
      "Home visits",
      "Group classes",
      "Private lessons",
    ],
  },
];
export const inType = (t: ListingType, c: { section: string; slug: string }) =>
  c.section === t.section &&
  (t.cats ? t.cats.includes(c.slug) : t.section !== "directory" || ![...HOME, ...HEALTH].includes(c.slug));
export const WEEK = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [0, "Sun"],
] as const;
export type DayHours = { day: number; opens: string; closes: string; is_closed: boolean };
export const ROLES = ["Owner", "Manager", "Employee with permission", "Customer or neighbor"];
