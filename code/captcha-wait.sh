#!/usr/bin/env bash
# Hand a captcha to a human: focus the tab, notify, wait for the success text.
#   bash captcha-wait.sh <tab id> '<success regex>' "<label>" [timeout seconds, default 300]
# Prints "solved" (exit 0) or "timeout" (exit 1). One captcha at a time across all agents
# (flock), so two tabs never fight for focus. The human solves it and clicks Submit if needed.
TAB=$1; RE=$2; WHAT=$3; T=${4:-300}
TOOLS=$(cd "$(dirname "$0")" && pwd)
exec 9>/tmp/captcha.lock
flock 9
curl -s "http://127.0.0.1:9229/json/activate/$TAB" >/dev/null
command -v notify-send >/dev/null && notify-send -u critical "Captcha: $WHAT" \
  "Solve it in the Chrome tab now in front, then click Submit if it is still there. Waiting ${T}s."
echo "$(date +%T) waiting $TAB $WHAT" >> /tmp/captcha.log
end=$((SECONDS+T))
while [ $SECONDS -lt $end ]; do
  if echo "document.body.innerText" | timeout 10 node "$TOOLS/cdp.mjs" "@$TAB" - 2>/dev/null | grep -Eiq "$RE"; then
    echo "$(date +%T) solved $TAB" >> /tmp/captcha.log
    echo solved
    exit 0
  fi
  sleep 3
done
echo "$(date +%T) timeout $TAB" >> /tmp/captcha.log
echo timeout
exit 1
