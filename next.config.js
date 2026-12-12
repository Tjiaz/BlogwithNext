// next.config.js - SIMPLE VERSION
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable image optimization temporarily
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/pandas-dataframes-the-foundation-of-efficient-data-analysis",
        destination: "/mastering-data-manipulation-with-pandas-dataframes",
        permanent: true,
      },
      {
        source: "/blog/pandas-dataframes-the-foundation-of-efficient-data-analysis",
        destination: "/mastering-data-manipulation-with-pandas-dataframes",
        permanent: true,
      },
    ];
  },
  // Remove any experimental options causing errors
  // experimental: {}, // Comment out or remove
};

module.exports = nextConfig;
