import type { NextConfig } from 'next';

const nextConfig = {
  typescript: {
    // should be checked in the pipeline anyway and takes a lot of time during build
    ignoreBuildErrors: true,
  },
  // if you do not host it on vercel for serverless environment enable this option
  // if you want to host it on vercel, remove this option
  // https://nextjs.org/docs/app/api-reference/config/next-config-js/output#automatically-copying-traced-files
  output: 'standalone',
  poweredByHeader: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        // 'self' and not 'none': /tiefenrausch frames its game from this site.
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
      ],
    },
  ],
  // public/sw.js stores the games again whenever the build changes.
  env: { NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA ?? '' },
} satisfies NextConfig;

export default nextConfig;
