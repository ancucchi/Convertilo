export function getCanonicalTrailingSlashRedirect(pathname: string): string | null {
  if (!pathname || pathname.endsWith("/")) {
    return null;
  }
  const lastSegment = pathname.split("/").pop() || "";
  if (lastSegment.includes(".")) {
    return null;
  }
  return `${pathname}/`;
}

export function normalizeDirectoryBaseHref(baseHref: string): string {
  try {
    const parsed = new URL(baseHref);
    const redirectPath = getCanonicalTrailingSlashRedirect(parsed.pathname);
    if (redirectPath) {
      parsed.pathname = redirectPath;
    }
    return parsed.href;
  } catch {
    return baseHref;
  }
}

export function resolveLocalAssetUrl(relativePath: string, baseHref: string): string {
  const normalizedBase = normalizeDirectoryBaseHref(baseHref);
  return new URL(relativePath, normalizedBase).href;
}
