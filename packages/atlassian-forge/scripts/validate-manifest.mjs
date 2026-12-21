#!/usr/bin/env node
/**
 * Offline manifest validation.
 *
 * `forge lint` resolves `app.id` over the network, so it cannot check a
 * manifest whose app has not been registered yet. This script runs the same
 * @forge/manifest validators the CLI depends on (the CLI pins this exact
 * package), so module shapes, references, and permissions can be checked
 * before anyone logs in.
 *
 * Run from the package root: `pnpm lint:manifest`.
 */

import { validate } from "@forge/manifest";

const result = await validate();

if (result.success) {
  console.log("manifest.yml is valid (schema, module references, permissions)");
  process.exit(0);
}

const errors = result.errors ?? [];
console.error(`manifest.yml has ${errors.length} problem(s):`);
for (const error of errors) {
  const where = error.line ? ` (line ${error.line})` : "";
  console.error(`  ${error.level ?? "error"}: ${error.message}${where}`);
}
process.exit(1);
