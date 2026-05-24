export function splitHref(href: string): { pathname: string; search: string } {
  const q = href.indexOf("?");
  if (q === -1) return { pathname: href, search: "" };
  return { pathname: href.slice(0, q), search: href.slice(q + 1) };
}

function normalizeSearch(search: string): string {
  if (!search) return "";
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}

/** Correspondance route active (pathname + query optionnelle). */
export function isHrefActive(
  pathname: string,
  searchParams: URLSearchParams | string,
  href: string
): boolean {
  const { pathname: hrefPath, search: hrefSearch } = splitHref(href);

  const pathMatch =
    pathname === hrefPath ||
    (hrefPath !== "/admin/dashboard" && pathname.startsWith(`${hrefPath}/`));

  if (!pathMatch) return false;
  if (!hrefSearch) return true;

  const current =
    typeof searchParams === "string"
      ? normalizeSearch(searchParams)
      : normalizeSearch(searchParams.toString());

  const expected = normalizeSearch(hrefSearch);
  if (!expected) return true;

  const expectedParams = new URLSearchParams(expected);
  for (const [key, value] of expectedParams.entries()) {
    if (searchParams instanceof URLSearchParams) {
      if (searchParams.get(key) !== value) return false;
    } else {
      const currentParams = new URLSearchParams(current);
      if (currentParams.get(key) !== value) return false;
    }
  }
  return true;
}
