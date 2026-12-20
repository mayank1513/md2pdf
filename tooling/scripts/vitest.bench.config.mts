import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@m2p/core": resolve(import.meta.dirname, "../../packages/core/src"),
      "@m2p/code": resolve(import.meta.dirname, "../../packages/code/src"),
      "@m2p/frontmatter": resolve(
        import.meta.dirname,
        "../../packages/frontmatter/src",
      ),
      "@m2p/math": resolve(import.meta.dirname, "../../packages/math/src"),
      "@m2p/math-wasm": resolve(
        import.meta.dirname,
        "../../packages/math-wasm/src",
      ),
      "@m2p/mermaid-node": resolve(
        import.meta.dirname,
        "../../packages/mermaid-node/src",
      ),
      "@m2p/remark-pdf-node": resolve(
        import.meta.dirname,
        "../../packages/remark-pdf-node/src",
      ),
      "@m2p/remark-section": resolve(
        import.meta.dirname,
        "../../packages/remark-section/src",
      ),
    },
  },
  test: {
    environment: "node",
    testTimeout: 30000,
  },
});
