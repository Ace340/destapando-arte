// The dashboard domain (ADR-0011): EXPO_PUBLIC_SITE_URL points to the site
// that serves /privacidad (ADR-0017). Single source shared by the privacy
// footers and the Ajustes row (ADR-0029) — read via process.env only. Absent
// env → undefined: callers hide their link instead of guessing a URL we
// don't control.
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL

// The served /privacidad page, single-sourced for every caller that links to
// it (privacy-footer, the Ajustes row). Undefined with an absent env — callers
// hide their link (ADR-0014: no claim rests on a link we don't control).
export function privacidadUrl(): string | undefined {
  return SITE_URL ? `${SITE_URL}/privacidad` : undefined
}
