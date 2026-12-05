import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(
  {
    ignores: [
      "**/node_modules/**",
      "dist/**",
      ".angular/**",
      ".nx/**",
      "tmp/**",
      "apps/api/src/generated/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,cjs,mjs,ts}"],
    plugins: { "@typescript-eslint": ts.plugin },
    rules: { "@typescript-eslint/no-require-imports": "error" },
  },
  {
    files: ["**/*.ts"],
    extends: ts.configs.recommended,
    rules: { "@typescript-eslint/no-explicit-any": "error" },
  },
);
