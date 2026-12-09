// Harness de navegador aislado. No se publica ni añade rutas QA al frontend.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const fromTsx = createRequire(require.resolve("tsx/package.json"));
const { build } = fromTsx("esbuild");
const out = path.join(root, ".tmp/ces-campaign-01/component-runtime");
await mkdir(out, { recursive: true });
for (const [name, entry] of [
  ["fixture", "interaction.tsx"],
  ["primitives-fixture", "primitives.tsx"],
]) {
  await build({
    entryPoints: [path.join(root, "tests/ces/fixtures", entry)],
    outfile: path.join(out, `${name}.js`), bundle: true, format: "esm", jsx: "automatic",
    nodePaths: [path.join(root, "apps/web/node_modules")],
    define: { "process.env.NODE_ENV": '"development"' },
  });
}
const css = (await Promise.all(["globals.css", "unified.css", "ces-components.css"].map(file => readFile(path.join(root, "apps/web/src/app", file), "utf8")))).join("\n").replace('@import "tailwindcss";', "").replace('@import "./ces-components.css";', "");
const server = createServer(async (request, response) => {
  const url = request.url === "/fixture.js" || request.url === "/primitives-fixture.js";
  if (url) {
    const file = request.url === "/fixture.js" ? "fixture.js" : "primitives-fixture.js";
    response.setHeader("Content-Type", "text/javascript");
    response.end(await readFile(path.join(out, file)));
  } else if (request.url === "/styles.css") {
    response.setHeader("Content-Type", "text/css"); response.end(css);
  } else if (request.url === "/" || request.url === "/primitives") {
    const script = request.url === "/primitives" ? "primitives-fixture.js" : "fixture.js";
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(`<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CES · prueba aislada</title><link rel="stylesheet" href="/styles.css"><body><div id="root"></div><script type="module" src="/${script}"></script></body></html>`);
  } else { response.statusCode = 404; response.end(); }
});
server.listen(5320, "127.0.0.1", () => console.log("CES isolated component runtime http://127.0.0.1:5320"));
process.once("SIGINT", () => server.close());
process.once("SIGTERM", () => server.close());
