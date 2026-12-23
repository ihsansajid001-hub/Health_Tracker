/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
  // Next.js would otherwise add an AGENTS.md file whenever the dev server starts.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

module.exports = nextConfig
