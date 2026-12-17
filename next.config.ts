import type { NextConfig } from 'next';

const root = process.cwd();
const config: NextConfig = {
  turbopack: { root },
  outputFileTracingRoot: root,
  // Allow Cloudflare Quick Tunnel hosts in dev (avoids blocked cross-origin requests)
  allowedDevOrigins: ['*.trycloudflare.com'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
};
export default config;
