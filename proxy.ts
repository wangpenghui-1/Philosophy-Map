import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy } from "./config/content-security-policy.mjs";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  const policy = contentSecurityPolicy(`'nonce-${nonce}' 'strict-dynamic'`);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-request-id", requestId);
  requestHeaders.set("content-security-policy", policy);
  const options = { request: { headers: requestHeaders } };
  // Requests with filters or a focused thinker retain their original public URL.
  const dynamicPages: Record<string, string> = { "/knowledge": "/knowledge/results", "/explore": "/explore/focus" };
  const target = dynamicPages[request.nextUrl.pathname];
  const response = target
    ? NextResponse.rewrite(new URL(target + request.nextUrl.search, request.url), options)
    : NextResponse.next(options);
  response.headers.set("content-security-policy", policy);
  response.headers.set("x-request-id", requestId);
  return response;
}

// Literal matchers let Next compile these rules into the CDN routing table.
export const config = {
  matcher: [
    "/account/:path*", "/admin/:path*", "/chat", "/compare/:path*", "/backend-status",
    "/explore/focus", "/knowledge/results", "/api/:path*",
    { source: "/explore", has: [{ type: "query", key: "thinker" }] },
    { source: "/knowledge", has: [{ type: "query", key: "q" }] },
    { source: "/knowledge", has: [{ type: "query", key: "type" }] },
    { source: "/knowledge", has: [{ type: "query", key: "region" }] },
    { source: "/knowledge", has: [{ type: "query", key: "tradition" }] },
    { source: "/knowledge", has: [{ type: "query", key: "tier" }] },
    { source: "/knowledge", has: [{ type: "query", key: "period" }] },
    { source: "/knowledge", has: [{ type: "query", key: "page" }] },
  ],
};
