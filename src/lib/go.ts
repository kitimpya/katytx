/** Full address for a redirect. Behind a host's proxy, req.url can hold the container's own address, so use the visitor's. */
export function go(req: Request, path: string) {
  const h = req.headers,
    host = h.get("x-forwarded-host")?.split(",")[0].trim() || h.get("host") || new URL(req.url).host,
    local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host),
    proto = h.get("x-forwarded-proto")?.split(",")[0].trim() || (local ? "http" : "https");
  return new URL(path, `${proto}://${host}`);
}
