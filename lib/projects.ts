import type { Project } from "@/lib/types";

export const PROJECTS: Project[] = [
  {
    slug: "keel",
    name: "Keel",
    client: "Meridian Bank",
    industry: "Finance",
    summary:
      "Retail onboarding for Meridian Bank, with passkeys and a calmer first week in the app.",
    aliases: ["Keel", "Meridian Bank", "Meridian"],
  },
  {
    slug: "lumen",
    name: "Lumen",
    client: "Northshore Health",
    industry: "Health",
    summary:
      "Clinic scheduling for Northshore Health, with one queue and plain language in the waiting room.",
    aliases: ["Lumen", "Northshore Health", "Northshore"],
  },
  {
    slug: "harbor",
    name: "Harbor",
    client: "City of Grayhaven",
    industry: "Civic",
    summary:
      "A permits portal for the City of Grayhaven, written first for residents and builders.",
    aliases: ["Harbor", "Grayhaven", "City of Grayhaven"],
  },
  {
    slug: "vesper",
    name: "Vesper",
    client: "Solstice Hotels",
    industry: "Hospitality",
    summary:
      "The loyalty programme for Solstice Hotels, including points, warnings, and brand review.",
    aliases: ["Vesper", "Solstice Hotels", "Solstice"],
  },
  {
    slug: "orchard",
    name: "Orchard",
    client: "Greenlane Markets",
    industry: "Retail",
    summary:
      "Grocery checkout for Greenlane Markets, including guest checkout and the Saturday outage.",
    aliases: ["Orchard", "Greenlane Markets", "Greenlane"],
  },
  {
    slug: "aster",
    name: "Aster",
    client: "Calder Logistics",
    industry: "Logistics",
    summary:
      "Fleet visibility for Calder Logistics, from depot signal to the telematics feed.",
    aliases: ["Aster", "Calder Logistics", "Calder"],
  },
  {
    slug: "paperlane",
    name: "Paperlane",
    client: "Folio Press",
    industry: "Media",
    summary:
      "The editorial system for Folio Press, where drafts stay put until an editor signs them.",
    aliases: ["Paperlane", "Folio Press", "Folio"],
  },
  {
    slug: "solace",
    name: "Solace",
    client: "Brightpath Schools",
    industry: "Education",
    summary: "Staff wellbeing for Brightpath Schools, built around opt in conversations.",
    aliases: ["Solace", "Brightpath Schools", "Brightpath"],
  },
  {
    slug: "studio",
    name: "Studio practice",
    client: "Marlow Studio",
    industry: "Operations",
    summary: "How Marlow Studio writes decisions, lessons, and closeout notes.",
    aliases: ["Studio practice", "Marlow Studio"],
  },
];

export function projectBySlug(slug: string | null | undefined): Project | null {
  if (!slug) return null;
  return PROJECTS.find((project) => project.slug === slug) ?? null;
}
