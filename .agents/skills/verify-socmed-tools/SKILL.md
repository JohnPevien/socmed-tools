---
name: verify-socmed-tools
description: Verify Socmed Tools previewer PRs locally with browse CLI. Use for a requested browser self-check of a post, profile, cover, ad, link, bio or UTM tool, including comparisons with a PR target branch.
---

# Verify Socmed Tools

Pick the PR in the [feature map](features/README.md). Each feature filename without `.md` is the tool ID. The [December 28 verification report](reports/2026-12-28/report.md) records the original results. Run browser checks only when the user explicitly requests a self-check. Use synthetic inputs and a trusted local build. The app runs in the connected browser without an account or backend.

## Launch

In PowerShell, resolve the runner from the repository root before switching to a PR checkout. Keep this copy of the skill available when testing older revisions.

```powershell
$check = (Resolve-Path .agents/skills/verify-socmed-tools/check.mjs).Path
```

Run the following commands in an isolated checkout or source snapshot of the revision under test. Record its commit SHA before building.

```powershell
pnpm install --frozen-lockfile --ignore-scripts
if ($LASTEXITCODE) { throw "Install failed" }
pnpm exec vite build
if ($LASTEXITCODE) { throw "Build failed" }
```

The [runner](check.mjs) starts Vite preview on a free loopback port for each invocation. It reads the build and Vite from the current directory. Readiness requires **Search tools** on Home and the **Preview** region after navigation.

## Doctor

```powershell
browse status
Get-Item package.json, dist/index.html, dist/vite.svg, node_modules/vite/dist/node/index.js, $check
```

Check that the extension is connected to the intended browser. Confirm the build came from the requested revision. Rebuild after changing revisions. Existing local storage or a Socmed Tools database on the chosen origin stops the check.

## Drive

Run the corresponding case from the feature map. On main, run the X case to check the shared workspace, uploads, export and mobile navigation.

```powershell
node $check x-post-previewer
if ($LASTEXITCODE) { throw "X workspace check failed" }
```

Each case runs through `browse execute --file -`. The runner searches the directory by ID, opens the result, reopens the tool through the sidebar, then reloads its direct URL. The JavaScript block in the feature file changes visible controls and checks the resulting preview. Review edits to these blocks before execution.

To prove a new tool was missing before the PR, build its target revision separately. Run the following command there.

```powershell
node $check --absent threads-post-previewer
if ($LASTEXITCODE) { throw "Baseline differs" }
```

An absent tool must have no matching directory card and must show **Tool not found** at the direct URL. For changes to existing tools, run the same positive case on both revisions instead. Supply several IDs only when the same build should satisfy them all.

## Evidence

Keep raw logs and temporary builds in the session's scratch directory. Save the finished report and sanitized evidence under a dated folder in this skill's `reports/` directory. Link to the case files and include the tested revisions. Omit private data and machine paths. A passing head returns `PASS`, the tool ID, the assertions and preview excerpts before and after the edits. A missing-tool baseline returns `ABSENT` and the ID. Require exit code zero and a matching verdict for every requested ID.

Report a failed assertion with the exact step and observed result. Treat missing builds, disconnected browsers and missing verdicts as inconclusive. These checks cover the named interactions. The X case exercises the clipboard fallback and captures the PNG before it reaches disk. Check operating system clipboard and file handling separately when needed.

## Cleanup

The runner closes its own tab and Vite server on completion or failure. It removes the test database, draft, theme and brand profile keys on an initially empty origin. Keep the session evidence. If the CLI is interrupted, use `browse tabs` to identify the tab by its test URL and close only that tab with `browse tabs close --tab <id>`.
