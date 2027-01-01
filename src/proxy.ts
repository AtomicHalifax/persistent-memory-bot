import { NextResponse, type NextRequest } from "next/server";

import { env } from "~/env";

/**
 * Only scripts this response names may run, so text that slips in from a chat, an app or a web page can't act as code.
 * Pictures load from here and Composio's logo host alone, so a planted image link can't carry a chat's words away.
 */
const contentSecurityPolicy = (nonce: string) =>
  [
    "default-src 'self'",
    // `next dev` compiles in the browser, which needs eval.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://logos.composio.dev",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

/** The same page at the site's own address, for a visit to one of Vercel's others, where signing in can't work. */
const ownAddress = (request: NextRequest) => {
  const own = new URL(env.BETTER_AUTH_URL);
  if (env.VERCEL_ENV !== "production" || request.nextUrl.host === own.host)
    return null;
  // Set part by part: a path like //evil.com, read as an address, would lead off the site.
  own.pathname = request.nextUrl.pathname;
  own.search = request.nextUrl.search;
  return own;
};

export function proxy(request: NextRequest) {
  const elsewhere = ownAddress(request);
  if (elsewhere !== null) return NextResponse.redirect(elsewhere, 308);
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);
  const headers = new Headers(request.headers);
  // Next reads the nonce from the policy for its own scripts; the layout reads x-nonce for ours.
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|icon.svg).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
