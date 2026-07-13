import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return {
      // beforeFiles runs before public/ and page files, so this serves the
      // static lecture page at "/" while keeping the clean URL (and leaves
      // /api/* and /lecture.html reachable as-is).
      beforeFiles: [{ source: "/", destination: "/lecture.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
