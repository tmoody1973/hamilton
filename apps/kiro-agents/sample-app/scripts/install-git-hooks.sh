#!/bin/sh
# Installs the git post-commit hook that sends save points to HAMILTON.
# Run once per clone or worktree:  sh scripts/install-git-hooks.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
hooks_dir="$(git rev-parse --git-path hooks)"
mkdir -p "$hooks_dir"
target="$hooks_dir/post-commit"
if [ -e "$target" ] && ! grep -q "HAMILTON" "$target"; then
  echo "A post-commit hook already exists at $target. Add this line to it instead:" >&2
  echo "  node \"$here/save-point.mjs\" || true" >&2
  exit 1
fi
cat > "$target" <<HOOK
#!/bin/sh
# HAMILTON save points. Never block a commit.
node "$here/save-point.mjs" || true
HOOK
chmod +x "$target"
echo "Installed HAMILTON post-commit hook at $target"
