#!/usr/bin/env node
// Open a tab in the background and print its target id.
//   node newtab.mjs <url>
// `curl -X PUT /json/new?<url>` brings the new tab to the front, which pulled focus away from a captcha
// tab he was solving while several agents opened tabs. Target.createTarget with background:true does not.
const [, , url] = process.argv;
const port = process.env.CDP_PORT || 9229;
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id !== 1) return;
  if (m.error) { console.error(JSON.stringify(m.error)); process.exit(1); }
  console.log(m.result.targetId);
  ws.close();
  process.exit(0);
};
ws.send(JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: url || "about:blank", background: true } }));
