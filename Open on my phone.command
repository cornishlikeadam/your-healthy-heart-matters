#!/bin/bash
# Lets a phone on the same Wi-Fi open the site while this window is open. Close the window to stop it.
# Anyone on this Wi-Fi could open it too, so use it at home, not on public Wi-Fi.
cd "$(dirname "$0")" || exit 1
mkdir -p data
for n in "$HOME/.local/bin/node" $(which -a node) /opt/homebrew/bin/node /usr/local/bin/node; do
  "$n" -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a==22&&b>=13)?0:1)" 2>/dev/null && NODE="$n" && break
done
[ -z "$NODE" ] && echo "This needs Node 22.13 or newer from nodejs.org." && read -r -p "Press Return to close." && exit 1
IP=$(ipconfig getifaddr en0 || ipconfig getifaddr en1)
[ -z "$IP" ] && echo "This Mac isn't on Wi-Fi." && read -r -p "Press Return to close." && exit 1
echo; echo "On your phone, on the same Wi-Fi, open:"; echo; echo "    http://$IP:8040"; echo; echo "Leave this window open while you look. Close it to stop."; echo
HOST=0.0.0.0 PORT=8040 exec "$NODE" --no-warnings server.js
