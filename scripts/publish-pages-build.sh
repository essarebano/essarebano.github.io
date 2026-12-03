#!/usr/bin/env bash
set -euo pipefail

sha="$1"
bundle="$(realpath "$2")"
tag="pages-build-$sha"
repo="${GH_REPO:?Set GH_REPO to the release repository.}"

python3 "$(dirname "$0")/pages_release.py" verify "$bundle" "$sha"

ref="$(gh api "repos/$repo/git/matching-refs/tags/$tag" \
  --jq ".[] | select(.ref == \"refs/tags/$tag\") | [.object.type, .object.sha] | join(\":\")")"
if [[ -z "$ref" ]]; then
  gh api "repos/$repo/git/refs" --method POST -f ref="refs/tags/$tag" -f sha="$sha" --silent
elif [[ "$ref" != "commit:$sha" ]]; then
  printf 'Build tag %s points to a different commit.\n' "$tag" >&2
  exit 1
fi

# A rerun may find an existing published release or a draft left by a failed upload.
draft="$(gh api "repos/$repo/releases?per_page=100" --paginate \
  --jq ".[] | select(.tag_name == \"$tag\") | .draft")"
if [[ "$draft" == "false" ]]; then
  published="$(mktemp -d)"
  trap 'rm -rf -- "$published"' EXIT
  gh release download "$tag" --dir "$published" \
    --pattern 'pages-site.zip' --pattern 'SHA256SUMS' --pattern 'build.json'
  python3 "$(dirname "$0")/pages_release.py" verify "$published" "$sha"
  cmp "$bundle/pages-site.zip" "$published/pages-site.zip"
  printf 'Verified existing Pages release %s.\n' "$tag"
  exit 0
fi

if [[ -z "$draft" ]]; then
  run_url="$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["workflow_run"])' "$bundle/build.json")"
  gh release create "$tag" --verify-tag --draft --prerelease --latest=false \
    --title "Pages build ${sha:0:12}" \
    --notes "Verified static site for commit $sha. Build and checks are recorded at $run_url."
elif [[ "$draft" != "true" ]]; then
  printf 'Unexpected release status for %s.\n' "$tag" >&2
  exit 1
fi

gh release upload "$tag" --clobber \
  "$bundle/pages-site.zip" "$bundle/SHA256SUMS" "$bundle/build.json"
gh release edit "$tag" --draft=false --prerelease --latest=false
