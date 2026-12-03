import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
// Built as one ESM module. React and the Crew SDK come from the Crew dashboard at runtime.
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root,
  plugins: [react()],
  build: {
    lib: { entry: "src/App.tsx", formats: ["es"], fileName: () => "index.mjs" },
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { external: ["react", "react-dom", "react/jsx-runtime", "@kirocrew/app-sdk", "@kirocrew/app-sdk/ui", "lucide-react"] },
  },
});
