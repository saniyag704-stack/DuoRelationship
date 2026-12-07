const PUBLIC_APP_ORIGIN = "https://saniyag704-stack.github.io";

const PREVIEW_HOST_SUFFIXES = [
  "lovable.app",
  "gpt-eng.com",
  "gptengineer.run",
  "lovableproject.com",
  "lovableproject-dev.com",
];

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function isEditorPreviewHost(hostname: string): boolean {
  const labels = hostname.toLowerCase().split(".");
  const first = labels[0];
  if (!first || !PREVIEW_HOST_SUFFIXES.some((suffix) => hostname.endsWith(`.${suffix}`))) {
    return false;
  }

  if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
  if (new RegExp(`^project--${UUID}-dev$`).test(first)) return true;
  if (new RegExp(`^live--${UUID}(?:-thr_[a-z0-9]+)?$`).test(first)) return true;

  // Editor live previews use the project UUID as the first hostname label.
  // Limit this form to Lovable's live-preview zones, not arbitrary domains.
  return (
    ["lovableproject.com", "lovableproject-dev.com"].some((suffix) =>
      hostname.endsWith(`.${suffix}`),
    ) && new RegExp(`^${UUID}$`, "i").test(first)
  );
}

/** Resolve share links to the public app instead of editor-only preview hosts. */
export function getShareOrigin(currentOrigin: string): string {
  try {
    const url = new URL(currentOrigin);
    if (isEditorPreviewHost(url.hostname)) return PUBLIC_APP_ORIGIN;
    return url.origin;
  } catch {
    return PUBLIC_APP_ORIGIN;
  }
}
