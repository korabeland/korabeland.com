/** Areas the sitemap never advertises. /for/, /off-trail and /notes (through
 *  vercel.json) send noindex and stay out of robots.txt, so that crawlers can
 *  still read it. /dev/ previews answer 404 in production. */
const UNLISTED_AREAS = new Set(["dev", "for", "notes", "off-trail"]);

/** Only the first part of the address counts: a public page such as
 *  /lab/notes-search may use the same word further along. */
export function isInSitemap(url: string): boolean {
  return !UNLISTED_AREAS.has(new URL(url).pathname.split("/")[1]);
}
