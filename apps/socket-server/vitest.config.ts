import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts"],
    exclude: ["dist/**", "node_modules/**"],
  },
  resolve: {
    alias: {
      "@blitzchill/shared": path.resolve(__dirname, "../../packages/shared/src"),
      "@blitzchill/db": path.resolve(__dirname, "src/__tests__/__mocks__/db.ts"),
    },
  },
});
