import { defineConfig, exports } from "cf/config";

import * as entrypoint from "./src/server.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "chip",
    entrypoint,
    domains: ["chip.codedbyben.com"],
    compatibilityDate: "2026-12-08",
    compatibilityFlags: ["nodejs_compat"],
    exports: { TableRoom: exports.durableObject({ storage: "sqlite" }) },
    observability: { enabled: true },
  },
});
