import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([...nextVitals, ...nextTs, {
  rules: {
    // Document navigation lets the offline worker cache complete server-rendered pages.
    "@next/next/no-html-link-for-pages": "off",
    "@next/next/no-location-assign-relative-destination": "off",
    // Images are already resized, self-hosted WebP assets with source dimensions.
    "@next/next/no-img-element": "off",
  },
}, globalIgnores([".next/**", "out/**", "public/**", "next-env.d.ts"])]);
