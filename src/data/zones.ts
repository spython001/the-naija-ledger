export const ZONES = [
  "North West",
  "North East",
  "North Central",
  "South West",
  "South East",
  "South South",
] as const;

export type Zone = (typeof ZONES)[number];

export const ZONE_SHORT: Record<Zone, string> = {
  "North West": "NW",
  "North East": "NE",
  "North Central": "NC",
  "South West": "SW",
  "South East": "SE",
  "South South": "SS",
};
