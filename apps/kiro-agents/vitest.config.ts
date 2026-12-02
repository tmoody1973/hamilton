import { defineConfig } from "vitest/config";

// sample-app has its own node:test tests, three of which fail on purpose.
export default defineConfig({ test: { include: ["src/**/*.test.ts"], exclude: ["sample-app/**", "node_modules/**"] } });
