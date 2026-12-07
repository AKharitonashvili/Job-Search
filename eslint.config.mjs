import js from "@eslint/js";
import angular from "angular-eslint";
import imports from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";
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
    plugins: {
      "@typescript-eslint": ts.plugin,
      "simple-import-sort": imports,
      "unused-imports": unusedImports,
    },
    rules: {
      "@typescript-eslint/no-require-imports": "error",
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^\\u0000"],
            ["^node:"],
            ["^@angular/", "^@nestjs/"],
            ["^@?\\w"],
            ["^"],
            ["^\\."],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
      "unused-imports/no-unused-imports": "error",
      "no-unused-vars": "off",
      "unused-imports/no-unused-vars": [
        "error",
        { vars: "all", args: "after-used", ignoreRestSiblings: true },
      ],
      eqeqeq: ["error", "always"],
      curly: ["error", "all"],
    },
  },
  {
    files: ["**/*.ts"],
    extends: ts.configs.recommended,
    languageOptions: {
      parserOptions: { project: "./tsconfig.eslint.json", tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/explicit-member-accessibility": ["error", { accessibility: "explicit" }],
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/member-ordering": [
        "error",
        {
          classes: {
            memberTypes: [
              "private-field",
              "protected-field",
              "public-field",
              "constructor",
              "public-method",
              "protected-method",
              "private-method",
            ],
          },
        },
      ],
    },
  },
  {
    files: ["apps/web/**/*.ts"],
    extends: angular.configs.tsRecommended,
    processor: angular.processInlineTemplates,
    rules: {
      "@angular-eslint/prefer-on-push-component-change-detection": "error",
      "@angular-eslint/prefer-signals": "error",
    },
  },
  {
    files: ["**/*.html"],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
);
