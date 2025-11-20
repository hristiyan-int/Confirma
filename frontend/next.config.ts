import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  },

  // Disable WebSocket for HMR (use polling instead)
  // This fixes the WebSocket connection error in production
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        poll: 1000, // Check for changes every second
        aggregateTimeout: 300, // Delay before rebuilding
      };
    }
    return config;
  },

  // Turbopack configuration - disable WebSocket for HMR
  turbopack: {
    // Use file polling instead of WebSocket for HMR
    // This works better when running dev server through reverse proxy
  },
};

export default nextConfig;
