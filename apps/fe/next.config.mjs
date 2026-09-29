/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [],
  experimental: {
    allowedDevOrigins: [
      'app.digitalinkglobal.id',
      'digisuite-staging.digitalinkglobal.id',
      'localhost:3000',
      'localhost:3010',
    ],
  },
};

export default nextConfig;
