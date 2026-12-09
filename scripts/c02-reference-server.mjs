// Ejecuta únicamente las referencias autorizadas; no copia ni modifica sus fuentes.
// Uso: node scripts/c02-reference-server.mjs owner|barber|reception|client|homeplus
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const desktop = path.dirname(workspace);
const references = {
  owner: ["YoungKingZ-Owner-Design", 5311],
  barber: ["YoungKingZ-Barber-Design", 5312],
  reception: ["YoungKingZ-Reception-Design", 5313],
  client: ["YoungKingZ-Client-Design", 5314],
  homeplus: ["figma-app", 5315],
};
const label = process.argv[2];
if (!Object.hasOwn(references, label)) throw new Error("Referencia no autorizada");
const [directory, port] = references[label];
const root = path.join(desktop, directory);
const cacheDir = path.join(workspace, ".tmp", "c02-recovery", "vite", label);
await mkdir(cacheDir, { recursive: true });

async function digestSource(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await digestSource(file));
    else if (entry.isFile()) files.push([path.relative(root, file), createHash("sha256").update(await readFile(file)).digest("hex")]);
  }
  return files.sort(([a], [b]) => a.localeCompare(b));
}
const sources = await digestSource(path.join(root, "src"));
await writeFile(path.join(cacheDir, "source-before.json"), JSON.stringify(sources, null, 2));
const { createServer } = await import(pathToFileURL(path.join(root, "node_modules/vite/dist/node/index.js")).href);
// Las configs Figma usan __dirname. El runner ESM no lo inyecta como el
// bundler habitual; un proceso por referencia permite este shim sin tocarla.
globalThis.__dirname = root;
const server = await createServer({
  root,
  configLoader: "runner",
  envDir: false,
  cacheDir,
  // URL.pathname de Client produce /C:/... en Windows; misma fuente, path nativo.
  resolve: { alias: { "@": path.join(root, "src") } },
  server: { host: "127.0.0.1", port, strictPort: true, open: false },
});
await server.listen();
server.printUrls();
console.log(`C02 referencia ${label}; ${sources.length} fuentes indexadas; caché en workspace.`);

async function close() {
  await server.close();
  const unchanged = JSON.stringify(await digestSource(path.join(root, "src"))) === JSON.stringify(sources);
  console.log(`Fuentes ${label} preservadas: ${unchanged}`);
  process.exit(unchanged ? 0 : 1);
}
process.once("SIGINT", close);
process.once("SIGTERM", close);
