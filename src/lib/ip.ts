import type { NextRequest } from "next/server";

export interface ResolvedClientIp {
  publicIp: string;
  forwardedIp: string;
  remoteIp: string;
  source: string;
  geoHint: string;
}

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, "").trim();
  if (!clean) return true;
  if (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean === "localhost" ||
    clean === "0.0.0.0" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("169.254.") ||
    clean.startsWith("fc") ||
    clean.startsWith("fd") ||
    clean.startsWith("fe80:")
  ) {
    return true;
  }
  const match172 = /^172\.(\d+)\./.exec(clean);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  return false;
}

function sanitizeIp(raw: string | null | undefined): string {
  if (!raw) return "";
  const first = raw.split(",")[0]?.trim() ?? "";
  return first.replace(/^::ffff:/i, "").slice(0, 64);
}

async function lookupEgressPublicIp(): Promise<{ ip: string; geo: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ip?: string };
    if (data.ip && !isPrivateOrLocalIp(data.ip)) {
      return { ip: data.ip, geo: "resolved-via-ipify" };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveClientPublicIp(
  req: NextRequest,
  clientReportedIp?: string
): Promise<ResolvedClientIp> {
  const cfIp = sanitizeIp(req.headers.get("cf-connecting-ip"));
  const trueClientIp = sanitizeIp(req.headers.get("true-client-ip"));
  const realIp = sanitizeIp(req.headers.get("x-real-ip"));
  const forwardedRaw = req.headers.get("x-forwarded-for") ?? "";
  const forwardedIps = forwardedRaw
    .split(",")
    .map((part) => sanitizeIp(part))
    .filter(Boolean);
  const firstForwarded = forwardedIps[0] ?? "";
  const firstPublicForwarded = forwardedIps.find((ip) => !isPrivateOrLocalIp(ip)) ?? "";
  const remoteIp =
    sanitizeIp((req as unknown as { ip?: string }).ip) ||
    realIp ||
    firstForwarded ||
    "127.0.0.1";

  const geoCountry = req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || "";
  const geoCity = req.headers.get("x-vercel-ip-city") || "";
  const geoHintHeader = [geoCity, geoCountry].filter(Boolean).join(", ");

  if (cfIp && !isPrivateOrLocalIp(cfIp)) {
    return {
      publicIp: cfIp,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "cf-connecting-ip",
      geoHint: geoHintHeader || "cloudflare-edge",
    };
  }
  if (trueClientIp && !isPrivateOrLocalIp(trueClientIp)) {
    return {
      publicIp: trueClientIp,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "true-client-ip",
      geoHint: geoHintHeader || "proxy-header",
    };
  }
  if (firstPublicForwarded) {
    return {
      publicIp: firstPublicForwarded,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "x-forwarded-for",
      geoHint: geoHintHeader || "proxy-forwarded",
    };
  }
  if (realIp && !isPrivateOrLocalIp(realIp)) {
    return {
      publicIp: realIp,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "x-real-ip",
      geoHint: geoHintHeader || "nginx-real-ip",
    };
  }

  const sanitizedClientIp = sanitizeIp(clientReportedIp);
  if (sanitizedClientIp && !isPrivateOrLocalIp(sanitizedClientIp)) {
    return {
      publicIp: sanitizedClientIp,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "client-public-ip-probe",
      geoHint: geoHintHeader || "local-network-with-public-probe",
    };
  }

  const egress = await lookupEgressPublicIp();
  if (egress) {
    return {
      publicIp: egress.ip,
      forwardedIp: forwardedRaw,
      remoteIp,
      source: "server-public-ip-lookup",
      geoHint: geoHintHeader || egress.geo,
    };
  }

  return {
    publicIp: remoteIp,
    forwardedIp: forwardedRaw,
    remoteIp,
    source: "local-socket-fallback",
    geoHint: "local-or-offline-network",
  };
}

