/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow larger file uploads via Next.js API routes
  api: {
    bodyParser: false, // We handle multipart manually
    responseLimit: "50mb",
  },
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "mammoth", "@prisma/client"],
  },
};

module.exports = nextConfig;
