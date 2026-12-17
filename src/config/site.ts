/**
 * Single reusable site configuration.
 * Rename `title` here to update the brand across the header, footer, metadata, and admin panel.
 */
export const SITE_CONFIG = {
  title: "The Naija Ledger",
  tagline: "Nigerian Presidential Election Polling Aggregator and Accuracy Tracker",
  subtitle: "Polling aggregator and accuracy tracker — who called it, who missed, and where 2027 stands.",
  /** Official / target 2027 Presidential Election Day (WAT, UTC+1) */
  election2027Date: "2027-01-16T08:00:00+01:00",
  election2027Label: "January 16, 2027",
} as const;
