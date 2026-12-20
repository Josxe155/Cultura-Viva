#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

comprobar_version() {
  if [[ $(git branch --show-current) != main || -n $(git status --porcelain) ]]; then
    echo "Guarda los cambios en un commit de main antes de publicar." >&2
    exit 1
  fi
  [[ $(git rev-parse HEAD) == "$version" ]] || exit 1
}

version=$(git rev-parse HEAD)
comprobar_version
npm test
comprobar_version
git push origin main
comprobar_version
npm run deploy:hosting
