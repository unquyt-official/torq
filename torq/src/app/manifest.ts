import type { MetadataRoute } from "next";

/** Lets members, trainers and owners "Add to Home screen" and open UnQuyt like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UnQuyt — Gym Management & AI Coaching",
    short_name: "UnQuyt",
    description:
      "Workouts, meal plans, check-in and fees for your gym, in one app.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f0f10",
    theme_color: "#f2672a",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
