/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile shared packages from the monorepo
  transpilePackages: ['@lectio/types'],
  // The journey screen used to live at /analytics; keep old links working.
  async redirects() {
    return [{ source: '/analytics', destination: '/journey', permanent: true }];
  },
};

export default nextConfig;
