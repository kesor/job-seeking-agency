#!/usr/bin/env node
// Minimal CDP client for the browser on 127.0.0.1:9229.
// usage: node cdp.mjs <url-substring|@targetId> <js-expression-file|-> [timeoutMs]
import { readFileSync } from "node:fs";

const [, , sel, exprArg, timeoutArg] = process.argv;
const timeout = Number(timeoutArg || 30000);
const port = process.env.CDP_PORT || 9229;

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
let t;
if (sel.startsWith("@")) t = targets.find((x) => x.id === sel.slice(1));
else t = targets.find((x) => x.type === "page" && x.url.includes(sel));
if (!t) {
  console.error("no target matching " + sel);
  console.error(targets.filter((x) => x.type === "page").map((x) => `${x.id} ${x.url}`).join("\n"));
  process.exit(2);
}
const expr = exprArg === "-" ? readFileSync(0, "utf8") : readFileSync(exprArg, "utf8");

const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
  }
};
const send = (method, params = {}) =>
  new Promise((res, rej) => { pending.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });

// A click from page JS (userGesture) on a file input would open the desktop file dialog; with
// interception on, Chrome sends an event instead, which this script ignores. Use act.mjs choose/upload
// to actually set a file.
await send("Page.enable");
await send("Page.setInterceptFileChooserDialog", { enabled: true });
const r = await send("Runtime.evaluate", {
  expression: expr,
  awaitPromise: true,
  returnByValue: true,
  userGesture: true,
});
ws.close();
if (r.exceptionDetails) {
  console.error(JSON.stringify(r.exceptionDetails, null, 2));
  process.exit(1);
}
process.stdout.write(typeof r.result.value === "string" ? r.result.value : JSON.stringify(r.result.value, null, 2));
