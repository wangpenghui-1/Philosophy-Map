/** @param {string} trustedScripts */
export function contentSecurityPolicy(trustedScripts) {
  let mediaOrigin = "";
  try {
    const parsed = new URL(process.env.NEXT_PUBLIC_MEDIA_ORIGIN ?? "");
    if (["http:", "https:"].includes(parsed.protocol)) mediaOrigin = parsed.origin;
  } catch {
    // An invalid deployment value must not be copied into a response header.
  }
  // `next dev --webpack` serves modules through `eval`, so the development
  // policy has to allow it. Production trusts only nonces or build-time hashes.
  const developmentScriptSources = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' ${trustedScripts} 'wasm-unsafe-eval'${developmentScriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:" + (mediaOrigin ? ` ${mediaOrigin}` : ""),
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob:" + (mediaOrigin ? ` ${mediaOrigin}` : ""),
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
