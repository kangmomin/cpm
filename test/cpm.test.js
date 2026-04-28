import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { resolveScope, run } from "../src/cpm.js";

test("resolveScope prioritizes local over project over user", () => {
  const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpm-project-"));
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpm-home-"));

  writeScope(path.join(homeDir, ".cpm/config.toml"), "user");
  writeScope(path.join(projectDir, ".cpm/plugins.toml"), "project");
  writeScope(path.join(projectDir, ".cpm/local.toml"), "local");

  assert.deepEqual(resolveScope(projectDir, { env: { HOME: homeDir } }), {
    scope: "local",
    source: "local",
    path: path.join(projectDir, ".cpm/local.toml"),
  });
});

test("resolveScope falls back to builtin project default", () => {
  const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpm-project-"));
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpm-home-"));

  assert.deepEqual(resolveScope(projectDir, { env: { HOME: homeDir } }), {
    scope: "project",
    source: "builtin",
    path: "",
  });
});

test("scope set preserves other config", () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpm-home-"));
  const configPath = path.join(homeDir, ".cpm/config.toml");

  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, 'marketplace = "claude-code"\ndefault_scope = "user"\n');

  run(["scope", "set", "project", "--location", "user"], { env: { HOME: homeDir } });

  assert.equal(
    fs.readFileSync(configPath, "utf8"),
    'marketplace = "claude-code"\ndefault_scope = "project"\n',
  );
});

function writeScope(filePath, scope) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `default_scope = "${scope}"\n`);
}
