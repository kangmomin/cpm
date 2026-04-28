#!/usr/bin/env node

import { run } from "../src/cpm.js";

try {
  const output = run(process.argv.slice(2));
  if (output) {
    process.stdout.write(output);
  }
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
