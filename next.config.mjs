/** @type {import('next').NextConfig} */
const nextConfig = {
  // Loaded straight from node_modules on the server instead of bundled. exceljs → unzipper mentions optional
  // add-ons (e.g. Amazon S3) the shop never uses, which a bundle would try to include.
  serverExternalPackages: ["@prisma/client", "bcryptjs", "exceljs", "unzipper", "mammoth"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Resized photos are kept for 30 days instead of being re-made every minute — less work for the server.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      // Product photos and other files in public/images: let browsers keep them for a day.
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default nextConfig;
