import { defineConfig } from "astro/config";

const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];
const owner = process.env.GITHUB_REPOSITORY_OWNER;
const isActions = process.env.GITHUB_ACTIONS === "true";

export default defineConfig({
  output: "static",
  site:
    isActions && owner && repo
      ? `https://${owner}.github.io/${repo}/`
      : "http://localhost:4321/",
  base: isActions && repo ? `/${repo}` : "/",
});
