import "server-only";
import { isIP } from "node:net";
import { env } from "@/config/env";

const HEADER = { vercel: "x-vercel-forwarded-for", cloudflare: "cf-connecting-ip", none: null };

/** The address set by the trusted edge, or null. X-Forwarded-For is never read. */
export function getClientIp(request: Request): string | null {
  const header = HEADER[env.CLIENT_IP_SOURCE];
  const ip = header && request.headers.get(header);
  // isIP rejects lists but accepts a zone such as "fe80::1%x", which is free text.
  return ip && isIP(ip) && !ip.includes("%") ? ip : null;
}

/**
 * The part of an address that one visitor cannot change easily: IPv4 whole, IPv6 by /64.
 * Without an address, everyone shares one bucket.
 * ponytail: a provider can hand out a /56 or /48, which is still many buckets. Widen the prefix
 * if the logs show it being used.
 */
export function ipBucket(ip: string | null): string {
  if (!ip) return "unknown";
  if (isIP(ip) === 4) return ip;
  // URL gives the one canonical spelling: lower case, no leading zeros, hex only.
  const [head = "", tail] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  // ::ffff:a.b.c.d is an IPv4 address, not a member of one large /64.
  if (groups.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    return groups
      .slice(6)
      .map((group) => parseInt(group, 16))
      .flatMap((group) => [group >> 8, group & 255])
      .join(".");
  }
  return `${groups.slice(0, 4).join(":")}::/64`;
}
