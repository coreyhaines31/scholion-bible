import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { gzipSync, brotliCompressSync } from "node:zlib";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const cargoBin = path.join(
  process.env.CARGO_HOME || path.join(homedir(), ".cargo"),
  "bin",
);
const cargo = existsSync(path.join(cargoBin, "cargo"))
  ? path.join(cargoBin, "cargo")
  : "cargo";
const bindgen = path.join(cargoBin, "wasm-bindgen");
const rustEnv = {
  ...process.env,
  PATH: [cargoBin, process.env.PATH].filter(Boolean).join(path.delimiter),
};
function run(command: string, args: string[]) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: rustEnv,
  });
  if (result.status !== 0)
    throw new Error(
      `${command} failed (${result.status ?? result.error?.message})`,
    );
}
const version = spawnSync(bindgen, ["--version"], {
  encoding: "utf8",
  env: rustEnv,
});
if (version.status !== 0 || !version.stdout.includes("0.2.130"))
  run(cargo, [
    "install",
    "wasm-bindgen-cli",
    "--version",
    "0.2.130",
    "--locked",
  ]);
run(cargo, [
  "build",
  "--locked",
  "--release",
  "--target",
  "wasm32-unknown-unknown",
  "--package",
  "bible-wasm",
]);
const output = path.join(root, "apps/web/public/wasm");
await mkdir(output, { recursive: true });
run(bindgen, [
  path.join(root, "target/wasm32-unknown-unknown/release/bible_wasm.wasm"),
  "--target",
  "web",
  "--out-dir",
  output,
  "--out-name",
  "bible_wasm",
]);
const wasm = await readFile(path.join(output, "bible_wasm_bg.wasm"));
const report = {
  version: 1,
  wasmBindgen: "0.2.130",
  rawBytes: wasm.byteLength,
  gzipBytes: gzipSync(wasm).byteLength,
  brotliBytes: brotliCompressSync(wasm).byteLength,
  glueBytes: (await stat(path.join(output, "bible_wasm.js"))).size,
  loading:
    "Lazy, browser-local; search can run in a worker. Scripture HTML does not depend on WASM.",
};
await writeFile(
  path.join(root, "data/reports/wasm-bundle.json"),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify(report));
