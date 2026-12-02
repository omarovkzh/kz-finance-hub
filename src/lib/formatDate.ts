/**
 * "2026-12-02" -> "02.12.2026" (the common Kazakh/Russian date order), by splitting the text.
 * No Date object and no Intl, so the result cannot shift with the time zone or differ between
 * Node and browsers.
 */
export function formatIsoDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match === null) throw new RangeError(`formatIsoDate expects YYYY-MM-DD, got "${iso}"`);

  const [, year = "", month = "", day = ""] = match;
  // Reject impossible dates such as 2026-02-30 or 2026-13-01 (UTC round trip, as in rules/schema).
  const probe = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(probe.getTime()) || probe.toISOString().slice(0, 10) !== iso) {
    throw new RangeError(`formatIsoDate got a date that does not exist: "${iso}"`);
  }
  return `${day}.${month}.${year}`;
}
