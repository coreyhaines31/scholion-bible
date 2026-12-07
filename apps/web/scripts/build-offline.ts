import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import ts from "typescript";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  web = path.join(root, "apps/web");
async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) =>
        entry.isDirectory()
          ? files(path.join(directory, entry.name))
          : [path.join(directory, entry.name)],
      ),
    )
  ).flat();
}
const catalog = JSON.parse(
  await readFile(path.join(root, "data/packs/catalog.json"), "utf8"),
) as {
  revision: string;
  assets: { category: string; url: string; sha256: string }[];
};
const plans = JSON.parse(
  await readFile(path.join(root, "data/packs/plans.json"), "utf8"),
) as { slug: string }[];
const routes = [
  "/",
  "/offline",
  "/bible",
  "/plans",
  "/plans/new",
  "/search",
  "/library",
  "/settings",
  "/explore",
  "/strongs",
  "/today",
  ...plans.map((plan) => `/plans/${plan.slug}`),
];
for (const route of ["about", "credits"]) {
  try {
    await readFile(path.join(web, `src/app/${route}/page.tsx`));
    routes.push(`/${route}`);
  } catch {
    /* Later source pages are included as soon as they exist. */
  }
}
const assets: { url: string; sha256?: string }[] = routes.map((url) => ({
  url,
}));
for (const file of (await files(path.join(web, ".next/static"))).filter(
  (file) => /\.(js|css|woff2)$/.test(file),
))
  assets.push({
    url: `/_next/static/${path.relative(path.join(web, ".next/static"), file).split(path.sep).map(encodeURIComponent).join("/")}`,
    sha256: createHash("sha256")
      .update(await readFile(file))
      .digest("hex"),
  });
for (const asset of catalog.assets.filter(
  (asset) =>
    asset.category === "fonts" ||
    (asset.category === "brand" &&
      /\/(mark|mark-inverse|wordmark|wordmark-inverse|favicon)\.(svg|ico)$|\/(app-icon-(192|512)|apple-touch-icon)\.png$/.test(
        asset.url,
      )),
)) {
  assets.push({ url: asset.url, sha256: asset.sha256 });
  if (asset.category === "brand") {
    assets.push(
      { url: `${asset.url}?v=colophon-1`, sha256: asset.sha256 },
      {
        url: asset.url.replace("/brand/", "/brand/colophon-1/"),
        sha256: asset.sha256,
      },
    );
  }
}
for (const name of ["bible_wasm.js", "bible_wasm_bg.wasm"])
  assets.push({
    url: `/wasm/${name}`,
    sha256: createHash("sha256")
      .update(await readFile(path.join(web, "public/wasm", name)))
      .digest("hex"),
  });
const id = (await readFile(path.join(web, ".next/BUILD_ID"), "utf8")).trim();
const source = await readFile(path.join(web, "src/service-worker.ts"), "utf8");
const compiled = ts
  .transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  })
  .outputText.replace(/^export\s*\{\s*\};?\s*$/gm, "");
await writeFile(
  path.join(web, "public/sw.js"),
  `const SW_BUILD=${JSON.stringify({ id, revision: catalog.revision, assets })};\n${compiled}`,
);
console.log(
  `Prepared offline reader ${id}: ${assets.length} shell assets, data pack ${catalog.revision}.`,
);
