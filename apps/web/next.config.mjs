/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile shared packages from the monorepo
  transpilePackages: ['@lectio/types'],
  // The journey screen used to live at /analytics; keep old links working.
  async redirects() {
    return [{ source: '/analytics', destination: '/journey', permanent: true }];
  },
  // On Vercel, /api is routed to the api service before it reaches this app.
  // `pnpm dev` runs the API on its own port, so send /api there in development.
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return [];
    const apiOrigin = process.env.API_DEV_ORIGIN ?? 'http://localhost:4000';
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
