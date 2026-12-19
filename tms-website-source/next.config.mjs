/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  reactStrictMode: true,
  // Relative asset paths so the static export can be hosted from any sub-path.
  // Built with a marker prefix, then rewritten to relative paths by scripts/relativize.mjs
  // so the static export works from any sub-path (e.g. an artifact host or a CDN folder).
  assetPrefix: process.env.NEXT_ASSET_PREFIX ?? '/__TMS_PREFIX__',
  transpilePackages: ['three'],
};
export default nextConfig;
