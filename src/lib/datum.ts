const formatter = new Intl.DateTimeFormat("sv-SE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Stockholm",
});

export function formatDatum(date: Date): string {
  return formatter.format(date);
}
