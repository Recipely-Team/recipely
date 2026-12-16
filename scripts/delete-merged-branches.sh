#!/usr/bin/env bash
# Deletes the branches a merge has finished with. Run by branch-cleanup.yml.
#
#   delete-merged-branches.sh pr <branch> <head-sha>    a pull request was merged
#   delete-merged-branches.sh push <before> <after>     dev was pushed, with local merges in it
#
# Never touches main or dev, and never a branch that moved after its merge: each
# delete names the commit it expects, and GitHub refuses it when the tip differs.
set -euo pipefail

is_protected() { case "$1" in main | dev) return 0 ;; *) return 1 ;; esac; }

mode="${1:-}"
merged=''
case "$mode" in
  pr)
    branch="$2" head="$3"
    ;;
  push)
    before="$2" after="$3"
    # First push of a branch, or a rewritten history: there is no range to read.
    if ! git merge-base --is-ancestor "$before" "$after" 2>/dev/null; then
      echo 'No readable range, nothing to do.'
      exit 0
    fi
    # What the push brought in through a merge. The first-parent line is dev's own
    # history, where a branch just created and still empty points: that one stays.
    merged="$(git rev-list "$before..$after" | grep -vxF -f <(git rev-list --first-parent "$after") || true)"
    ;;
  *)
    echo "usage: $0 pr <branch> <head-sha> | push <before> <after>" >&2
    exit 2
    ;;
esac

remote_branches="$(git ls-remote --heads origin)"
leases=() refspecs=()
while read -r sha ref; do
  [ -n "$ref" ] || continue
  name="${ref#refs/heads/}"
  if is_protected "$name"; then continue; fi
  if [ "$mode" = pr ]; then
    if [ "$name" != "$branch" ] || [ "$sha" != "$head" ]; then continue; fi
  else
    if ! grep -qxF "$sha" <<<"$merged"; then continue; fi
  fi
  echo "delete $name ($sha)"
  leases+=("--force-with-lease=$ref:$sha")
  refspecs+=(":$ref")
done <<<"$remote_branches"

if [ "${#refspecs[@]}" -eq 0 ]; then
  echo 'No merged branch to delete.'
  exit 0
fi
git push "${leases[@]}" origin "${refspecs[@]}"
