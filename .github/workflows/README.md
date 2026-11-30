# GitHub Actions Workflows

## Release Workflow

`release.yml` fires on a `v*` tag and:

1. **`notes-gate`**: refuses the release unless `CHANGELOG.md` has a non-empty
   section for this version.
2. **`build`**: verifies the tag matches `package.json`, installs, lints,
   compiles, runs the tests under `xvfb`, packages the `.vsix`, uploads it as
   the `extension` artifact, and creates the GitHub Release with it attached.
3. **`publish`**: downloads that **same** `.vsix` and publishes it to the VS
   Code Marketplace with `vsce publish --packagePath`.
4. **`publish-openvsx`**: publishes that same `.vsix` to Open VSX with
   `ovsx publish --trusted-publishing`, in parallel with `publish`. It stores no
   token: Open VSX trusts this repository's `release.yml` by its GitHub OIDC
   token, so renaming the file breaks it.
5. **`announce`**: once `publish` succeeds, posts the release to Slack
   #releases. It cannot fail the release.

Step 3 is worth reading twice. It used to re-checkout and re-run `vsce publish`,
which repackages from source, so the Marketplace got a *different build* from
the one attached to the Release and exercised by the tests. It now publishes the
tested bytes.

### Publishing is NOT optional

This file previously said publishing happens "if `VSCE_PAT` is set". That was
never true, and the difference matters: `publish` is gated only on the tag shape
(`v*`, no pre-release suffix), so **on a matching tag with no `VSCODE_VSCE_PAT`
secret in Secret Manager the job fails the release** rather than skipping quietly.

That is the correct behaviour and should stay. A publish step that silently
skips when its credential is missing is how you ship a tag that looks released
and never reached anyone, the same failure this project has already hit twice
elsewhere (a secret scanner with no API key, and an API-contract gate with no
token, both reporting success for months while doing nothing).

To enable publishing:

1. Get a Personal Access Token from <https://marketplace.visualstudio.com/manage>
2. Store it in Google Secret Manager (`promptguard-production-472014`) as `VSCODE_VSCE_PAT`, with the per-secret grant for the release identity. GitHub holds no secrets: the `publish` job reads it at run time (see `AGENTS.md`, "GitHub holds no secrets").

### How to release

1. Add the version's section to `CHANGELOG.md`: `notes-gate` rejects the tag
   otherwise.
2. Bump `version` in `package.json`, commit, push.
3. Tag and push:
   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

Pre-release tags (`v0.1.0-beta`) build and create a Release but do not publish
to the Marketplace or Open VSX.

## CI Workflow

`ci.yml` runs on every push and PR to `main`, as **two parallel jobs** so a
formatting nit does not wait behind the test run:

| Job | Does |
|---|---|
| `lint` | the GitHub-secrets, agent-file and dash checks, the architecture fitness check (`scripts/check-architecture.mjs`), `npm run lint`, `npm run format:check` |
| `test` | compile, assert `out/extension.js` exists, `xvfb-run npm test`, `vsce package` |

Neither gates the other; both report as soon as they know.

Docs-only changes are skipped via `paths-ignore`.
