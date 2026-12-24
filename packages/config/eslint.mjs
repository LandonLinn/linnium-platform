import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// eslint-config-next 15 still ships the old config format. ESLint's own
// @eslint/eslintrc converts it, and is loaded through ESLint so it does not
// have to be a dependency of this repo.
const require = createRequire(import.meta.url);
const { FlatCompat } = createRequire(require.resolve("eslint/package.json"))(
  "@eslint/eslintrc",
);

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

/** For apps/account and apps/internal. */
export const appConfig = [
  { ignores: [".next/**", ".turbo/**", "out/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

/** For packages/*, which have no pages of their own. */
export const packageConfig = [
  ...appConfig,
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
];
