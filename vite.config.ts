import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

const generated = ["src/routeTree.gen.ts", "dist/**", ".cloudflare/**"];

export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  // The engine tests are plain TypeScript: no Worker or router needed.
  plugins: lazyPlugins(() =>
    process.env.VITEST
      ? []
      : [cloudflare(), tailwindcss(), tanstackStart(), react({ compiler: true })],
  ),
  test: { include: ["src/**/*.test.ts"] },
  fmt: { ignorePatterns: [...generated, "pnpm-lock.yaml"], printWidth: 100, sortImports: {} },
  lint: {
    ignorePatterns: generated,
    plugins: ["typescript", "react", "jsx-a11y", "unicorn", "import", "oxc"],
    categories: { correctness: "error", suspicious: "warn", perf: "warn" },
    rules: {
      "react/react-in-jsx-scope": "off",
      "import/no-unassigned-import": "off",
      // TypeScript already checks return types, and these guard clauses read better.
      "typescript/consistent-return": "off",
      "typescript/no-unsafe-type-assertion": "off",
      "react/exhaustive-deps": "error",
      "react/rules-of-hooks": "error",
    },
    overrides: [
      {
        files: ["**/*.test.ts", "e2e/**"],
        rules: { "unicorn/consistent-function-scoping": "off", "no-await-in-loop": "off" },
      },
    ],
    options: { typeAware: true, typeCheck: true },
  },
});
