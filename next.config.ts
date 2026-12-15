import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["gaia.loc", "lh"],
  // Static export only for the Capacitor phone build (GAIA_STATIC=1). The web app runs as a server
  // so the studio can sync its encrypted vault to Neon through app/api/vault.
  ...(process.env.GAIA_STATIC ? { output: "export" as const } : {}),

  // Disable image optimization (not supported in static export)
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
