#!/usr/bin/env bash
# Shared pace for LinkedIn across all agents. Call before every LinkedIn page load or fetch:
#   bash li-gate.sh          waits until at least GAP seconds since the last LinkedIn hit by any agent
#   bash li-gate.sh 429      records an HTTP 429: every agent's next gate waits BACKOFF seconds
# Six agents loading pages at once got HTTP 429. 20 seconds apart and a five-minute pause after
# a 429 were the starting values.
GAP=${LI_GAP:-20}; BACKOFF=${LI_BACKOFF:-300}; DIR=${LI_GATE_DIR:-/tmp/li-gate}
mkdir -p "$DIR"
exec 9>"$DIR/lock"; flock 9
now=$(date +%s)
if [ "$1" = 429 ]; then
  echo $((now + BACKOFF)) > "$DIR/next"
  echo "$(date +%T) 429, pause ${BACKOFF}s" >> "$DIR/log"
  exit 0
fi
next=$(cat "$DIR/next" 2>/dev/null || echo 0)
[ "$next" -gt "$now" ] && sleep $((next - now))
echo $(( $(date +%s) + GAP )) > "$DIR/next"
