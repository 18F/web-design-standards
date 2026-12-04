#!/usr/bin/env bash
# Runs the browser projects in the Playwright Linux container that matches the
# locked Playwright version, so local results match CI. macOS WebKit cannot
# Tab through links like Linux WebKit, so WebKit results only count from here.
#
#   testing/support/linux-browsers.sh --project "checkbox/webkit"
#
# Arguments go to `vitest run --config vitest.accessibility.config.mjs`. Build
# first (`npm run build`); the container reuses the host's build, the asset
# directories the design-system adapter names.
set -euo pipefail

engine="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(git rev-parse --show-toplevel)"
cd "$root"
git_dir="$(cd "$(git rev-parse --git-common-dir)" && pwd -P)"
version="$(node -p 'require("./package-lock.json").packages["node_modules/playwright"].version')"
image="mcr.microsoft.com/playwright:v${version}-noble"

# The host node_modules holds macOS binaries (esbuild, sass-embedded), so the
# container installs its own into a volume keyed by the lockfile. The volume is
# mounted where the host node_modules really lives, because worktrees often
# symlink node_modules and dist from another checkout. npm ci replaces a
# symlinked node_modules with a directory, which would land in the host
# checkout, so the container installs from the directory the link points into.
lock_hash="$(shasum -a 256 package-lock.json | cut -c1-12)"
volume="uswds-accessibility-linux-modules-${lock_hash}"
modules="$root/node_modules"
[[ -e "$modules" ]] || mkdir "$modules"
modules="$(cd "$modules" && pwd -P)"

# Docker Desktop mis-mounts `-v path:path:ro`, so every mount uses --mount.
mounts=(
  --mount "type=bind,src=$root,dst=$root"
  --mount "type=volume,src=$volume,dst=$modules"
)
# Each asset directory the design-system adapter serves, mounted where it
# really lives when that is outside the checkout.
assets="$(node --input-type=module -e '
  const { pathToFileURL } = await import("node:url");
  const { adapter } = await import(pathToFileURL(process.argv[1]).href);
  for (const directory of new Set(Object.values(adapter.assets)))
    console.log(directory);
' "$engine/adapter.mjs")"
while IFS= read -r directory; do
  [[ -d "$root/$directory" ]] || {
    echo "$directory/ is missing; run npm run build first" >&2
    exit 1
  }
  real="$(cd "$root/$directory" && pwd -P)"
  [[ "$real" == "$root" || "$real" == "$root/"* ]] ||
    mounts+=(--mount "type=bind,src=$real,dst=$real,readonly")
done <<< "$assets"
# The evidence reporter records the commit, and a worktree's .git file points
# into the main checkout's git directory.
[[ "$git_dir" == "$root/"* ]] ||
  mounts+=(--mount "type=bind,src=$git_dir,dst=$git_dir,readonly")

environment=(
  -e LINUX_MODULES="$modules"
  -e GIT_CONFIG_COUNT=1
  -e GIT_CONFIG_KEY_0=safe.directory
  -e GIT_CONFIG_VALUE_0='*'
)
for name in RUN_KNOWN_BUGS ACCESSIBILITY_RESULTS_DIR TEST_NAME_PATTERN CI; do
  [[ -n "${!name:-}" ]] && environment+=(-e "$name")
done
# TLS-inspecting proxies need their CA inside the container for npm ci.
if [[ -n "${NODE_EXTRA_CA_CERTS:-}" && -f "$NODE_EXTRA_CA_CERTS" ]]; then
  mounts+=(--mount "type=bind,src=$NODE_EXTRA_CA_CERTS,dst=/certs/ca.pem,readonly")
  environment+=(-e NODE_EXTRA_CA_CERTS=/certs/ca.pem -e NPM_CONFIG_CAFILE=/certs/ca.pem)
fi

exec docker run --rm --init --ipc=host \
  "${mounts[@]}" "${environment[@]}" -w "$root" "$image" \
  bash -c '
    set -euo pipefail
    if [[ ! -f node_modules/.linux-install-complete ]]; then
      project="$(dirname "$LINUX_MODULES")"
      if [[ "$project" != "$PWD" ]]; then
        # Outside the checkout only mounts exist there, so the copies stay in
        # the container.
        [[ "$project/" != "$PWD/"* ]] || {
          echo "node_modules links inside the checkout; link it from outside" >&2
          exit 1
        }
        for file in package.json package-lock.json .npmrc; do
          [[ ! -f "$file" ]] || cp "$file" "$project/"
        done
      fi
      (cd "$project" && npm ci --ignore-scripts --no-audit --no-fund)
      touch node_modules/.linux-install-complete
    fi
    exec npx vitest run --config vitest.accessibility.config.mjs "$@"
  ' bash "$@"
