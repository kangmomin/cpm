# cpm

`cpm` is a prototype CLI for managing Codex-compatible plugins with a Claude Code marketplace-compatible source model.

## Install

```bash
npm install -g @kangmomin/cpm
cpm scope get
```

## Scope Model

`cpm` supports three npm-like config scopes:

- `user`: machine-wide defaults stored at `~/.cpm/config.toml`
- `project`: shared project config stored at `<project>/.cpm/plugins.toml`
- `local`: checkout-local overrides stored at `<project>/.cpm/local.toml`

Effective scope resolution is:

```text
local > project > user > builtin(project)
```

## Commands

```bash
npm install
npm start -- scope get
npm start -- scope paths
npm start -- scope set user
npm start -- scope set project
npm start -- scope set local
```

Use `--project DIR` to target a specific project directory:

```bash
npm start -- scope set project --project /path/to/project
npm start -- scope get --project /path/to/project
```

Use `--location` when you want to write a default scope into a different config layer:

```bash
npm start -- scope set project --location user
npm start -- scope set local --location project
```

`local` config is intentionally ignored by git.

## Install as a CLI

For local development:

```bash
npm link
cpm scope get
```

Or install from this checkout:

```bash
npm install -g .
cpm scope get
```

Publish to npm with:

```bash
npm publish
```

Run tests with:

```bash
npm test
```
