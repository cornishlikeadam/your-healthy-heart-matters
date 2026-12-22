#!/bin/bash
# Starts the heart site on this Mac if it isn't running, then opens it.
cd "$(dirname "$0")" || exit 1
mkdir -p data
if ! nc -z localhost 8030 2>/dev/null; then
  # Use the first copy of Node that actually runs and is new enough.
  for n in "$HOME/.local/bin/node" $(which -a node) /opt/homebrew/bin/node /usr/local/bin/node; do
    "$n" -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a==22&&b>=13)?0:1)" 2>/dev/null && NODE="$n" && break
  done
  [ -z "$NODE" ] && echo "This needs Node 22.13 or newer from nodejs.org." && read -r -p "Press Return to close." && exit 1
  nohup "$NODE" server.js > data/server.log 2>&1 &
  for i in 1 2 3 4 5 6 7 8 9 10; do nc -z localhost 8030 2>/dev/null && break; sleep .5; done
fi
open http://localhost:8030
