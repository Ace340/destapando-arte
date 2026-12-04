// The dashboard domain (ADR-0011): EXPO_PUBLIC_SITE_URL points to the site
// that serves /privacidad (ADR-0017). Single source shared by the privacy
// footers and the Ajustes row (ADR-0029) — read via process.env only. Absent
// env → undefined: callers hide their link instead of guessing a URL we
// don't control.
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL
