/** Only link to well-formed HTTPS URLs; never allow executable URL schemes. */
export function safeReelUrl(value: string | null | undefined): string | null {
  if (!value || value.trim().length > 1000) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
