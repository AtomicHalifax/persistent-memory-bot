/**
 * Importing env here validates it at build time. `SKIP_ENV_VALIDATION` skips that for lint and
 * tests only: `src/env.js` refuses it during `next build`, which it learns from `NEXT_PHASE`.
 */

// The Content-Security-Policy is in src/proxy.ts, since it changes on every request.
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  // `next dev` otherwise writes its own agent rules into the repo on every run.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

/** @param {string} phase */
export default async function nextConfig(phase) {
  process.env.NEXT_PHASE ??= phase;
  await import("./src/env.js");
  return config;
}
