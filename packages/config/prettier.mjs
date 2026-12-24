import { fileURLToPath } from "node:url";

const fromRoot = (path) =>
  fileURLToPath(new URL(`../../${path}`, import.meta.url));

/** @type {import("prettier").Config} */
const config = {
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: fromRoot("apps/account/app/globals.css"),
  overrides: [
    {
      files: "apps/internal/**",
      options: {
        tailwindStylesheet: fromRoot("apps/internal/app/globals.css"),
      },
    },
  ],
};

export default config;
