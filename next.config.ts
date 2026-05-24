import type { NextConfig } from "next";

const OBLIGATION = (category: string, sub?: string) => {
  const base = `/admin/obligations/liste?category=${category}`;
  return sub ? `${base}&subcategory=${sub}` : base;
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,

  async redirects() {
    return [
      { source: "/tva", destination: OBLIGATION("fiscale", "tva"), permanent: false },
      { source: "/is", destination: OBLIGATION("fiscale", "is"), permanent: false },
      { source: "/ir", destination: OBLIGATION("fiscale", "ir"), permanent: false },
      {
        source: "/declarations-sociales",
        destination: "/admin/obligations/liste?category=sociale",
        permanent: false,
      },
      {
        source: "/obligations-formalites",
        destination: "/admin/obligations",
        permanent: false,
      },
      {
        source: "/tableau-commande",
        destination: "/admin/hr/analytics",
        permanent: false,
      },
      {
        source: "/commandes",
        destination: "/admin/facturation/achats-depenses",
        permanent: false,
      },
      {
        source: "/conformite/fiscal/tva",
        destination: OBLIGATION("fiscale", "tva"),
        permanent: false,
      },
      {
        source: "/conformite/fiscal/is",
        destination: OBLIGATION("fiscale", "is"),
        permanent: false,
      },
      {
        source: "/conformite/fiscal/ir",
        destination: OBLIGATION("fiscale", "ir"),
        permanent: false,
      },
      {
        source: "/conformite/social/declarations-sociales",
        destination: "/admin/obligations/liste?category=sociale",
        permanent: false,
      },
      { source: "/conformite", destination: "/admin/obligations", permanent: false },
      { source: "/pilotage", destination: "/admin/hr/analytics", permanent: false },
      {
        source: "/facturation/commandes",
        destination: "/admin/facturation/achats-depenses",
        permanent: false,
      },
      { source: "/admin/tva", destination: OBLIGATION("fiscale", "tva"), permanent: false },
      { source: "/admin/is", destination: OBLIGATION("fiscale", "is"), permanent: false },
      { source: "/admin/ir", destination: OBLIGATION("fiscale", "ir"), permanent: false },
      {
        source: "/admin/tableau-commande",
        destination: "/admin/hr/analytics",
        permanent: false,
      },
      {
        source: "/admin/commandes",
        destination: "/admin/facturation/achats-depenses",
        permanent: false,
      },
    ];
  },

  // Tree-shake large icon / animation / chart libraries so that named imports
  // only pull in what is actually used (otherwise lucide-react & friends pull
  // hundreds of modules into the client bundle).
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "recharts",
      "date-fns",
      "@radix-ui/react-slot",
      "zustand",
    ],
    // Faster cold dev restarts: persist Turbopack compiler artefacts to disk.
    turbopackFileSystemCacheForDev: true,
  },

  // Keep heavy server-only deps out of the route handler bundles. They are
  // required at runtime via Node's resolver instead of being bundled.
  serverExternalPackages: [
    "docx",
    "docxtemplater",
    "pizzip",
    "pg",
    "@supabase/ssr",
    "@supabase/supabase-js",
  ],

  // Modern image formats reduce LCP weight when next/image is used in the future.
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
