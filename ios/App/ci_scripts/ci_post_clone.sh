#!/bin/sh
# Xcode Cloud post-clone script.
#
# Why this exists:
# The Capacitor iOS project resolves its plugins through a LOCAL Swift package
# (ios/App/CapApp-SPM/Package.swift) whose dependencies point at
# ../../../node_modules/@capacitor/*. Those folders only exist after the Node
# dependencies are installed. Xcode Cloud clones the repo and goes straight to
# Swift Package resolution, so without this script SPM fails with
# "@capacitor/app doesn't exist in the file system".
#
# ci_post_clone.sh runs BEFORE dependency resolution, which is exactly the hook
# we need: install Node, install node_modules, then run `cap sync ios` so the
# native project (public/ web assets, capacitor.config.json, plugin list) is in
# place before Xcode builds.
set -e

REPO_ROOT=${CI_PRIMARY_REPOSITORY_PATH:-"$(cd "$(dirname "$0")/../../.." && pwd)"}
echo "==> Repository root: $REPO_ROOT"
cd "$REPO_ROOT"

# --- 1. Make sure a WORKING Node is available
# Exit code 134 is a crash (abort), not an ordinary failure. Builds kept dying
# with it even once dependencies installed, i.e. at the first real use of Node:
# the Homebrew build can be linked against libraries the build image lacks.
# So never trust "node exists": run it, and if it is missing or crashes use the
# official self-contained build from nodejs.org instead of Homebrew.
node_ok() { command -v node >/dev/null 2>&1 && node -e "process.exit(0)" >/dev/null 2>&1; }
if ! node_ok; then
  NODE_VERSION=v22.12.0
  case "$(uname -m)" in arm64|aarch64) NODE_ARCH=arm64 ;; *) NODE_ARCH=x64 ;; esac
  case "$(uname -s)" in Darwin) NODE_OS=darwin ;; *) NODE_OS=linux ;; esac
  NODE_DIR="$HOME/.node-ci"
  echo "==> Installing Node $NODE_VERSION ($NODE_OS-$NODE_ARCH) from nodejs.org"
  rm -rf "$NODE_DIR" && mkdir -p "$NODE_DIR"
  if curl -fsSL "https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-$NODE_OS-$NODE_ARCH.tar.gz" | tar -xz -C "$NODE_DIR" --strip-components=1; then
    export PATH="$NODE_DIR/bin:$PATH"
  fi
fi
if node_ok; then echo "==> node $(node -v)"; else echo "!! No working Node; Capacitor will run under bun" >&2; fi

# --- 2. Install JS dependencies (this creates node_modules/@capacitor/*)
# bun.lock is the lockfile the project keeps current, so install from it exactly.
# package-lock.json is not maintained: `npm ci` rejected it and the fallback
# re-resolved the whole website's dependency tree on every build, which is slow
# and can abort the build. npm stays only as a last resort.
install_with_bun() {
  if ! command -v bun >/dev/null 2>&1; then
    echo "==> Installing bun"
    curl -fsSL https://bun.sh/install | bash || return 1
    export PATH="$HOME/.bun/bin:$PATH"
  fi
  echo "==> bun $(bun --version)"
  # Install scripts are for building the website; the native project does not need them.
  bun install --frozen-lockfile --ignore-scripts
}
echo "==> Installing dependencies"
if ! install_with_bun; then
  echo "!! bun install failed, falling back to npm" >&2
  rm -rf node_modules
  export NODE_OPTIONS="--max-old-space-size=4096"
  npm install --no-audit --no-fund --ignore-scripts
  unset NODE_OPTIONS
fi

# --- 3. Sanity check the packages the local Swift package points at
for pkg in app browser push-notifications share splash-screen status-bar; do
  if [ ! -d "node_modules/@capacitor/$pkg" ]; then
    echo "!! Missing node_modules/@capacitor/$pkg after install" >&2
    exit 1
  fi
done

# --- 4. Generate the native bits Xcode needs (capacitor.config.json, public/, plugins)
echo "==> Running capacitor sync"
CAP_CLI="node_modules/@capacitor/cli/bin/capacitor"
if node_ok && node "$CAP_CLI" sync ios; then
  :
else
  echo "!! capacitor sync under Node failed, retrying under bun" >&2
  export PATH="$HOME/.bun/bin:$PATH"
  bun --bun "$CAP_CLI" sync ios
fi

echo "==> ci_post_clone.sh finished successfully"
