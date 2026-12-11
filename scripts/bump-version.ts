#!/usr/bin/env node
/**
 * Bump package version in the four release manifests (YAYIN.md).
 * Does not publish. Usage: node scripts/bump-version.ts 0.3.0
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ver = process.argv[2];
if (!ver || !/^\d+\.\d+\.\d+$/.test(ver)) {
  console.error("usage: node scripts/bump-version.ts X.Y.Z");
  process.exit(1);
}

const root = join(import.meta.dirname, "..");

function patchJson(path: string, mut: (j: Record<string, unknown>) => void) {
  const p = join(root, path);
  const j = JSON.parse(readFileSync(p, "utf8")) as Record<string, unknown>;
  mut(j);
  writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
  console.log("updated", path);
}

patchJson("package.json", (j) => {
  j.version = ver;
});
patchJson("server.json", (j) => {
  j.version = ver;
  const pkgs = j.packages as { version?: string }[] | undefined;
  if (Array.isArray(pkgs)) for (const p of pkgs) p.version = ver;
});
patchJson(".claude-plugin/plugin.json", (j) => {
  j.version = ver;
});
patchJson("mcpb/manifest.json", (j) => {
  j.version = ver;
});

console.log(`manifests -> ${ver}. Next: move CHANGELOG Unreleased → [${ver}], then YAYIN.md steps.`);
