import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(
  {
    ignores: [
      "**/node_modules/**",
      "dist/**",
      ".angular/**",
      ".nx/**",
      "apps/api/src/generated/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  { files: ["**/*.ts"], rules: { "@typescript-eslint/no-explicit-any": "error" } },
);
