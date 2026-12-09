import oxlint from "eslint-plugin-oxlint";
import prettier from "eslint-config-prettier";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";
import { localPlugin } from "./tests/lint-rules/no-comments.js";

export default tseslint.config(
  {
    ignores: [
      "node_modules",
      "coverage",
      ".wrangler",
      ".stryker-tmp",
      "reports",
      "worker-configuration.d.ts",
    ],
  },
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  sonarjs.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { local: localPlugin },
    rules: {
      "local/no-comments": "error",
    },
    linterOptions: {
      noInlineConfig: true,
    },
  },
  {
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  ...oxlint.buildFromOxlintConfigFile("./.oxlintrc.json"),
  prettier,
);
