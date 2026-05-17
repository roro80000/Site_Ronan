#!/usr/bin/env bash
# Déploiement production Netlify — uniquement sur demande explicite.
# Usage : ./scripts/deploy-netlify.sh ["message de déploiement optionnel"]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MESSAGE="${1:-Deploy manuel $(date '+%Y-%m-%d %H:%M')}"

if ! command -v netlify >/dev/null 2>&1; then
  echo "Netlify CLI introuvable. Installation : brew install netlify-cli"
  exit 1
fi

if [[ -f .env ]]; then
  set -a
  # shellcheck source=/dev/null
  source .env
  set +a
fi

echo "→ Déploiement production sur ronanottini.fr…"
netlify deploy --prod --dir . --message "$MESSAGE"
echo "✔ Site en ligne : https://ronanottini.fr"
