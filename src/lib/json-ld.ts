/**
 * The site's Person, for pages that point at the full node on the home page.
 * Google reads each page alone, so a bare @id fails its check for a name.
 */
export const PERSON_REFERENCE = {
  "@type": "Person",
  "@id": "https://korabeland.com/#person",
  name: "Korab Eland",
  url: "https://korabeland.com/about",
} as const;

/** The page, author and picture every article's JSON-LD names. Both arguments
 *  are root-relative paths. */
export function articleIdentity(path: string, image?: string) {
  const url = `https://korabeland.com${path}`;
  return {
    url,
    author: PERSON_REFERENCE,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    ...(image ? { image: `https://korabeland.com${image}` } : {}),
  };
}

/**
 * Serialize JSON-LD for an inline script safely.
 *
 * JSON.stringify escapes JSON syntax but does not escape HTML-sensitive
 * characters. Replacing them keeps content-backed values from closing the
 * surrounding <script> element while preserving valid JSON for JSON.parse.
 */
export function serializeJsonLd(value: unknown): string {
  const json = JSON.stringify(value);
  if (json === undefined) {
    throw new TypeError("JSON-LD value must be serializable");
  }
  return json
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
