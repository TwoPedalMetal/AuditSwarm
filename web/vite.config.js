import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `vite preview` serves the production build with the same security headers as Netlify
// (read from ../netlify.toml), so CSP problems show up locally before a deploy.
// The dev server doesn't get the CSP: React's hot reload injects an inline script.
function netlifyHeaders() {
  try {
    const toml = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
    const pick = (name) => toml.match(new RegExp(`^\\s*${name}\\s*=\\s*"([^"]*)"`, "m"))?.[1];
    const headers = {};
    for (const name of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]) {
      const v = pick(name);
      if (v) headers[name] = v;
    }
    return headers;
  } catch {
    return {};
  }
}

export default defineConfig({
  plugins: [react()],
  preview: { headers: netlifyHeaders() },
  // The bundle includes the sample policy documents from team.json, so it is a little over 500 kB.
  build: { sourcemap: false, chunkSizeWarningLimit: 800 },
});
