import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  serverExternalPackages: ['takumi-js', '@takumi-rs/core'],
  reactStrictMode: true,
  // Or `next dev` writes an AGENTS.md, and each of these is for a part of it
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Every page is also there as Markdown, which its copy button uses
  async rewrites() {
    return [{ source: '/:path*.mdx', destination: '/llms.mdx/:path*' }];
  },
};

export default withMDX(config);
