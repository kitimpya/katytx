export function parseUa(u: string) {
  const bot = !u || /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget|python|axios/i.test(u);
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(u)
    ? "Tablet"
    : /mobi|iphone|android/i.test(u)
      ? "Mobile"
      : "Desktop";
  const browser = /edg\//i.test(u)
    ? "Edge"
    : /opr\//i.test(u)
      ? "Opera"
      : /samsungbrowser/i.test(u)
        ? "Samsung Internet"
        : /firefox|fxios/i.test(u)
          ? "Firefox"
          : /chrome|crios/i.test(u)
            ? "Chrome"
            : /safari/i.test(u)
              ? "Safari"
              : "Other";
  const os = /windows/i.test(u)
    ? "Windows"
    : /iphone|ipad|ipod/i.test(u)
      ? "iOS"
      : /android/i.test(u)
        ? "Android"
        : /mac os/i.test(u)
          ? "macOS"
          : /cros/i.test(u)
            ? "ChromeOS"
            : /linux/i.test(u)
              ? "Linux"
              : "Other";
  return { bot, device, browser, os };
}
export function channelOf(ref: string, query: string, own: string) {
  let host: string | null = null;
  try {
    host = ref ? new URL(ref).hostname.replace(/^www\./, "") : null;
  } catch {
    host = null;
  }
  if (host && host === own.replace(/^www\./, "").split(":")[0]) host = null;
  const m = new URLSearchParams(query).get("utm_medium")?.toLowerCase() ?? "";
  const channel =
    /email|newsletter/.test(m) || /(^|\.)mail\.|outlook\.live/.test(host ?? "")
      ? "Email"
      : /social/.test(m) ||
          /facebook|instagram|(^|\.)t\.co$|twitter|(^|\.)x\.com$|linkedin|pinterest|reddit|tiktok|youtube|nextdoor/.test(
            host ?? "",
          )
        ? "Social"
        : /cpc|ppc|paid|display|affiliate/.test(m)
          ? "Other"
          : /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|yandex|baidu|brave)\./.test(host ?? "")
            ? "Organic search"
            : host
              ? "Referral"
              : m
                ? "Other"
                : "Direct";
  return { channel, host };
}
