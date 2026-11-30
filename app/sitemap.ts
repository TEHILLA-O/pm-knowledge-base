import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL || "http://localhost:3000";
  const paths = ["", "/knowledge", "/projects", "/decisions", "/lessons", "/ask", "/add", "/drafts", "/login"];
  return paths.map((path) => ({ url: `${base}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.6 }));
}
