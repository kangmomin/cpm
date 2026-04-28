import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEFAULT_SCOPE = "project";
const USER_CONFIG_REL = ".cpm/config.toml";
const PROJECT_CONFIG_REL = ".cpm/plugins.toml";
const LOCAL_CONFIG_REL = ".cpm/local.toml";
const VALID_SCOPES = new Set(["user", "project", "local"]);
const DEFAULT_SCOPE_LINE = /^default_scope\s*=\s*"([^"]+)"\s*$/m;

export function run(args, options = {}) {
  if (
    args.length === 0 ||
    args[0] === "help" ||
    args[0] === "--help" ||
    args[0] === "-h"
  ) {
    return usage();
  }

  if (args[0] !== "scope") {
    throw new Error(`unknown command "${args[0]}"`);
  }

  return runScope(args.slice(1), options);
}

function runScope(args, options) {
  if (args.length === 0) {
    throw new Error("missing scope subcommand: get, set, or paths");
  }

  switch (args[0]) {
    case "get": {
      const projectDir = parseProjectDir(args.slice(1));
      const resolved = resolveScope(projectDir, options);
      return `scope = "${resolved.scope}"\nsource = "${resolved.source}"\npath = "${resolved.path}"\n`;
    }
    case "set":
      return setScope(args.slice(1), options);
    case "paths": {
      const projectDir = parseProjectDir(args.slice(1));
      return layers(projectDir, options)
        .map((layer) => `${layer.name} = "${layer.path}"`)
        .join("\n") + "\n";
    }
    default:
      throw new Error(`unknown scope subcommand "${args[0]}"`);
  }
}

function setScope(args, options) {
  if (args.length === 0) {
    throw new Error("missing scope value: user, project, or local");
  }

  const scope = args[0];
  if (!VALID_SCOPES.has(scope)) {
    throw new Error(`invalid scope "${scope}": expected user, project, or local`);
  }

  let location = scope;
  let projectDir = ".";
  for (let index = 1; index < args.length; index += 1) {
    switch (args[index]) {
      case "--location":
        if (index + 1 >= args.length) {
          throw new Error("missing value for --location");
        }
        location = args[index + 1];
        index += 1;
        break;
      case "--project":
        if (index + 1 >= args.length) {
          throw new Error("missing value for --project");
        }
        projectDir = args[index + 1];
        index += 1;
        break;
      default:
        throw new Error(`unknown option "${args[index]}"`);
    }
  }

  if (!VALID_SCOPES.has(location)) {
    throw new Error(`invalid location "${location}": expected user, project, or local`);
  }

  const layer = layerByName(projectDir, location, options);
  writeDefaultScope(layer.path, scope);

  return `set default_scope = "${scope}" in ${location} config\npath = "${layer.path}"\n`;
}

export function resolveScope(projectDir, options = {}) {
  for (const layer of [
    mustLayer(projectDir, "local", options),
    mustLayer(projectDir, "project", options),
    mustLayer(projectDir, "user", options),
  ]) {
    const scope = readDefaultScope(layer.path);
    if (scope) {
      return { scope, source: layer.name, path: layer.path };
    }
  }

  return { scope: DEFAULT_SCOPE, source: "builtin", path: "" };
}

function layers(projectDir, options) {
  return [
    mustLayer(projectDir, "user", options),
    mustLayer(projectDir, "project", options),
    mustLayer(projectDir, "local", options),
  ];
}

function layerByName(projectDir, name, options) {
  if (!VALID_SCOPES.has(name)) {
    throw new Error(`invalid location "${name}"`);
  }
  return mustLayer(projectDir, name, options);
}

function mustLayer(projectDir, name, options) {
  switch (name) {
    case "user":
      return { name: "user", path: path.join(homeDir(options), USER_CONFIG_REL) };
    case "project":
      return { name: "project", path: path.join(projectDir, PROJECT_CONFIG_REL) };
    default:
      return { name: "local", path: path.join(projectDir, LOCAL_CONFIG_REL) };
  }
}

function homeDir(options) {
  return options.env?.HOME || options.env?.USERPROFILE || os.homedir() || ".";
}

function parseProjectDir(args) {
  let projectDir = ".";
  for (let index = 0; index < args.length; index += 1) {
    switch (args[index]) {
      case "--project":
        if (index + 1 >= args.length) {
          throw new Error("missing value for --project");
        }
        projectDir = args[index + 1];
        index += 1;
        break;
      default:
        throw new Error(`unknown option "${args[index]}"`);
    }
  }
  return projectDir;
}

function readDefaultScope(filePath) {
  let content;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw new Error(`read ${filePath}: ${error.message}`);
  }

  const match = content.match(DEFAULT_SCOPE_LINE);
  if (!match) {
    return null;
  }
  if (!VALID_SCOPES.has(match[1])) {
    throw new Error(`invalid default_scope "${match[1]}" in ${filePath}`);
  }
  return match[1];
}

function writeDefaultScope(filePath, scope) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o755 });

  let content = "";
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new Error(`read ${filePath}: ${error.message}`);
    }
  }

  const line = `default_scope = "${scope}"`;
  if (content.trim() === "") {
    content = `${line}\n`;
  } else if (DEFAULT_SCOPE_LINE.test(content)) {
    content = content.replace(DEFAULT_SCOPE_LINE, line);
    if (!content.endsWith("\n")) {
      content += "\n";
    }
  } else {
    if (!content.endsWith("\n")) {
      content += "\n";
    }
    content += `${line}\n`;
  }

  fs.writeFileSync(filePath, content, { mode: 0o644 });
}

function usage() {
  return `cpm manages Codex-compatible plugins with npm-like scope resolution.

Usage:
  cpm scope get [--project DIR]
  cpm scope paths [--project DIR]
  cpm scope set <user|project|local> [--location <user|project|local>] [--project DIR]
`;
}
