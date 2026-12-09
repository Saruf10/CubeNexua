import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CUBE Nexus",
    short_name: "CUBE Nexus",
    description:
      "Universal file conversion and document processing platform for CUBE, IIT Madras.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F8FA",
    theme_color: "#102D46",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
