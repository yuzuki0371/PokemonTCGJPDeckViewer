import cloudflareLint from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig, lazyPlugins } from "vite-plus";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

import { cloudflare } from "@cloudflare/vite-plugin";

// https://vite.dev/config/
export default defineConfig({
  fmt: {
    printWidth: 120,
    quoteProps: "consistent",
    trailingComma: "es5",
    arrowParens: "avoid",
    ignorePatterns: [],
  },
  lint: {
    extends: [cloudflareLint],
    env: cloudflareLint.env,
    ignorePatterns: cloudflareLint.ignorePatterns,
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        // JSXのイベントハンドラーにasync関数を渡せるようにする（rejectはハンドラー内で処理する）
        files: ["**/*.tsx"],
        rules: {
          "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  staged: {
    "*": "vp fmt --check --no-error-on-unmatched-pattern",
  },
  plugins: [lazyPlugins(() => [react(), tailwindcss()]), cloudflare()],
  base: "/",
});
