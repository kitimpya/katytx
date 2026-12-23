import "server-only";
import { lookup } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";
/** Addresses inside our own server or network. An image link may never reach them. */
const inside = new BlockList();
for (const [a, n] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  inside.addSubnet(a, n, "ipv4");
/** Only ordinary public IPv4 addresses. Every image host has one. */
export const isPublic = (ip: string) => isIP(ip) === 4 && !inside.check(ip, "ipv4");
const MAX = 5 * 1048576;
/** Downloads one picture from a public https address. The address is checked at the moment of connecting. */
export function fetchImage(link: string, hops = 3): Promise<Uint8Array> {
  return new Promise((done, fail) => {
    let u: URL;
    try {
      u = new URL(link);
    } catch {
      return fail(new Error("The link is not valid."));
    }
    if (u.protocol !== "https:" || (u.port && u.port !== "443") || u.username || isIP(u.hostname.replace(/[[\]]/g, "")))
      return fail(new Error("Only ordinary https links work."));
    const q = request(
      u,
      {
        timeout: 15000,
        headers: { "User-Agent": "ExploreKatyTX/1.0", Accept: "image/webp,image/png,image/jpeg,image/avif" },
        lookup: (host, o, cb) =>
          lookup(host, { family: 4, all: true }, (e, list) => {
            const ip = list?.find((x) => isPublic(x.address));
            if (e || !ip || list.some((x) => !isPublic(x.address)))
              return cb(e ?? Object.assign(new Error("That address is not public."), { code: "EBLOCKED" }), []);
            if (o.all) cb(null, [ip]);
            else cb(null, ip.address, 4);
          }),
      },
      (r) => {
        const s = r.statusCode ?? 0;
        if (s >= 300 && s < 400 && r.headers.location) {
          r.destroy();
          if (!hops) return fail(new Error("The link redirects too many times."));
          let next: string;
          try {
            next = new URL(r.headers.location, u).href;
          } catch {
            return fail(new Error("The link is not valid."));
          }
          return fetchImage(next, hops - 1).then(done, fail);
        }
        if (s !== 200) {
          r.destroy();
          return fail(new Error(`The website did not send the picture (${s}).`));
        }
        const parts: Buffer[] = [];
        let n = 0;
        r.on("data", (d: Buffer) => {
          n += d.length;
          if (n > MAX) {
            r.destroy();
            fail(new Error("The picture is over 5 MB."));
          } else parts.push(d);
        });
        r.on("end", () => done(new Uint8Array(Buffer.concat(parts))));
        r.on("error", fail);
      },
    );
    const stop = setTimeout(() => q.destroy(new Error("The website took too long.")), 25000);
    q.on("timeout", () => q.destroy(new Error("The website took too long.")));
    q.on("error", fail);
    q.on("close", () => clearTimeout(stop));
    q.end();
  });
}
