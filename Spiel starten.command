#!/bin/zsh
# Doppelklick startet das Spiel auf dem Mac (braucht Node.js).
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null; then
  echo "Node.js fehlt. Bitte von https://nodejs.org installieren und noch einmal starten."
  read -r "?Mit der Eingabetaste schließen."
  exit 1
fi
node tools/start.mjs
