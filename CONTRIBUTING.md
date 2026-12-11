# Contributing to PromptGuard VS Code Extension

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | >= 22 | [nodejs.org](https://nodejs.org/) |
| npm | latest | Comes with Node.js |
| VS Code | >= 1.80.0 | [code.visualstudio.com](https://code.visualstudio.com/) |
| pre-commit | latest | `pip install pre-commit` |
| xvfb | latest (Linux only) | `sudo apt install xvfb` |

## Quick Start

```bash
git clone https://github.com/promptguardhq/promptguard-vscode.git
cd promptguard-vscode
npm install
pre-commit install          # Install pre-commit hooks
npm run compile             # Compile TypeScript
npm test                    # Run tests (requires VS Code test runner)
```

## Development Workflow

### Build

```bash
npm run compile             # One-time TypeScript compilation
npm run watch               # Watch mode - recompile on changes
```

### Code Quality

```bash
npm run lint                # ESLint on src/
npm run lint:fix            # ESLint with auto-fix
npm run format              # Format with Prettier
npm run format:check        # Check formatting without fixing
```

The project uses ESLint + Prettier (not Biome).

### Debugging in VS Code

The repo includes `.vscode/launch.json` with two configurations:

1. **Run Extension** -- press `F5` to launch an Extension Development Host with the extension loaded. Edit code, then restart the host (`Ctrl+Shift+F5`) to pick up changes.

2. **Extension Tests** -- select "Extension Tests" in the Run/Debug dropdown and press `F5` to run the test suite in a VS Code instance with full extension API access.

Both configurations run `npm run compile` as a pre-launch task automatically.

## Testing

### Running Tests

```bash
npm test                    # Run all tests (macOS/Windows)
xvfb-run -a npm test        # Run all tests on headless Linux (CI)
```

Tests use `@vscode/test-electron` and Mocha. They launch a real VS Code instance, so they cannot run in a plain Node.js process.

### Test Files

| File | What it tests |
|---|---|
| `src/test/suite/extension.test.ts` | Extension activation, command registration |
| `src/test/suite/cli.test.ts` | CLI wrapper helpers: `CliExecutionError`, `--api-key` redaction in logged args, CLI output sanitizing, quota-error detection |
| `src/test/suite/cliInstaller.test.ts` | CLI auto-install helpers: release asset name per platform and arch, checksum file parsing |
| `src/test/suite/diagnostics.test.ts` | Diagnostic provider (inline warnings for unprotected LLM calls) |
| `src/test/suite/codeActions.test.ts` | Quick-fix code actions |
| `src/test/suite/treeView.test.ts` | Sidebar tree view provider |
| `src/test/suite/secrets.test.ts` | API key input validation (`pg_` prefix, empty and truncated keys) |
| `src/test/suite/cliContract.test.ts` | CLI JSON contract, exit codes, response schemas, `CliExecutionError`, API-key passing |
| `src/test/suite/statusBar.test.ts` | Status bar states, and that a failed status reads "Unavailable", not "Not initialized" |

### Test Entry Point

Tests are bootstrapped via `src/test/runTest.ts` which downloads and launches VS Code, then runs `src/test/suite/index.ts` which discovers all `*.test.ts` files using Mocha's glob runner.

## Packaging

### Build a Local VSIX

```bash
npx vsce package --no-dependencies
```

`vsce` is a pinned devDependency (`@vscode/vsce` in `package.json`), so `npm install` already provides it; do not install it globally, or you package with a different version than CI and the release workflow do.

This produces a `.vsix` file you can install in VS Code via:

```
View > Command Palette > "Extensions: Install from VSIX..."
```

The `--no-dependencies` flag is used because the extension has no runtime npm dependencies (only devDependencies).

## CI/CD

CI runs on every push to `main` and on PRs into `main` (`.github/workflows/ci.yml`), as two jobs. Changes that touch only Markdown, `docs/`, `LICENSE*`, `.gitignore`, `.editorconfig` or `.vscodeignore` skip both jobs; the secret scan below still runs on them.

| Job | What it does |
|---|---|
| **Lint and Format** | GitHub-holds-no-secrets check, agent-file and no-dashes checks, architecture fitness check (`scripts/check-architecture.mjs`), `npm run lint` (ESLint) + `npm run format:check` (Prettier) |
| **Test and Build** | `npm run compile` (tsc), checks `out/extension.js` exists, `xvfb-run -a npm test` (headless VS Code on Linux), then `npx vsce package --no-dependencies` (verify the VSIX builds) |

Secret scanning (gitleaks) runs on every push and PR in `.github/workflows/secret-scan.yml`, kept out of `ci.yml` so docs-only commits are still scanned.

Reproduce CI locally (after `npm ci`):

```bash
bash scripts/check.sh
```

It runs every CI check except packaging, in order: the GitHub-holds-no-secrets, agent-file and no-dashes checks, the architecture fitness check, lint, format check, compile, and the VS Code tests. Run `npx vsce package --no-dependencies` as well when you change packaging. `bash scripts/check.sh --fast` skips the tests; the pre-push hook runs that. On headless Linux, run the full gate under `xvfb-run -a`.

## Releasing

Releases are triggered by pushing a tag matching `v*`:

```bash
# 1. Update version in package.json
# 2. Move the CHANGELOG.md entries under a `## [0.4.0] - <date>` heading
# 3. Commit and push to main
git tag v0.4.0
git push origin v0.4.0
```

The release workflow (`.github/workflows/release.yml`):

1. Refuses the tag unless `CHANGELOG.md` has a non-empty `## [<version>]` section (`scripts/changelog-section.sh`), and unless the tag matches the `package.json` version
2. Lints, compiles, tests, and packages the extension
3. Creates a GitHub Release with the `.vsix` attached, its notes taken from that CHANGELOG section
4. Publishes to the VS Code Marketplace via `npx vsce publish --packagePath`, so the Marketplace gets the exact `.vsix` attached to the GitHub Release
5. Publishes the same `.vsix` to Open VSX (the registry Cursor, Windsurf and other forks search) via `npx ovsx publish --trusted-publishing`

Marketplace publishing uses a Personal Access Token (the Marketplace has no OIDC publishing), stored in Google Secret Manager as `VSCODE_VSCE_PAT` and read by the release job at run time; GitHub holds no secrets. Open VSX needs no stored token at all: it trusts this repository's `release.yml` by its GitHub OIDC token, through a trusted-publisher registration on open-vsx.org under the `promptguard` namespace. Renaming `release.yml` breaks that registration. Tags containing a hyphen (e.g., `v0.4.0-beta`) create a release but skip both registries.

## PR Checklist

- [ ] `bash scripts/check.sh` passes (use `xvfb-run -a bash scripts/check.sh` on headless Linux)
- [ ] New functionality has tests in `src/test/suite/`
- [ ] PR description explains the change

## Reporting Issues

Open an issue at https://github.com/promptguardhq/promptguard-vscode/issues with:

- VS Code version
- Extension version
- PromptGuard CLI version (if applicable)
- Minimal reproduction steps
