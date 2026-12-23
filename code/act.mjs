#!/usr/bin/env node
// Drive one tab of the browser on 127.0.0.1:9229 with real input events, for application forms.
//
//   node act.mjs <url-substring|@targetId> upload <css> <file>   set a file input's file, no dialog
//   node act.mjs <url-substring|@targetId> choose <css> <file>   click a button that opens a file chooser, fill it, no dialog
//   node act.mjs <url-substring|@targetId> type <css> <text>     focus, clear, insert text
//   node act.mjs <url-substring|@targetId> click <css>           mouse click at the element centre
//   node act.mjs <url-substring|@targetId> key <Enter|Tab|...>   one key press
//   node act.mjs <url-substring|@targetId> shot <out.png>        screenshot of the viewport
//   node act.mjs <url-substring|@targetId> goto <url>            navigate and wait 5 s
//
// React and Workday forms ignore `el.value = x` from Runtime.evaluate, and `el.click()` on
// some buttons, because they listen for trusted input events. Input.insertText and
// Input.dispatchMouseEvent are trusted. A file input cannot be set from page JS at all, hence
// DOM.setFileInputFiles. The <css> may pierce one iframe level as "iframe-css >>> inner-css".
const [, , sel, cmd, a, b] = process.argv;
const port = process.env.CDP_PORT || 9229;
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const t = sel.startsWith("@")
  ? targets.find((x) => x.id === sel.slice(1))
  : targets.find((x) => x.type === "page" && x.url.includes(sel));
if (!t) {
  console.error("no target matching " + sel + "\n" + targets.filter((x) => x.type === "page").map((x) => `${x.id} ${x.url}`).join("\n"));
  process.exit(2);
}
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function find(css) {
  const { root } = await send("DOM.getDocument", { depth: -1, pierce: true });
  let base = root.nodeId;
  let inner = css;
  if (css.startsWith("deep:#")) {
    // Pierces open shadow roots (SmartRecruiters spl-* web components): finds the first element with this id.
    const want = css.slice(6);
    const walk = (n) => {
      if (n.attributes) { const i = n.attributes.indexOf("id"); if (i >= 0 && n.attributes[i + 1] === want) return n; }
      for (const c of [...(n.children || []), ...(n.shadowRoots || []), ...(n.contentDocument ? [n.contentDocument] : [])]) { const r = walk(c); if (r) return r; }
      return null;
    };
    const hit = walk(root);
    if (!hit) throw new Error("no element for " + css);
    return hit.nodeId;
  }
  if (css.includes(">>>")) {
    const [frameCss, rest] = css.split(">>>").map((s) => s.trim());
    const { nodeId } = await send("DOM.querySelector", { nodeId: base, selector: frameCss });
    if (!nodeId) throw new Error("no iframe for " + frameCss);
    const { node } = await send("DOM.describeNode", { nodeId, depth: -1, pierce: true });
    if (!node.contentDocument) throw new Error("iframe has no same-process document: " + frameCss);
    const pushed = await send("DOM.pushNodesByBackendIdsToFrontend", { backendNodeIds: [node.contentDocument.backendNodeId] });
    base = pushed.nodeIds[0];
    inner = rest;
  }
  const { nodeId } = await send("DOM.querySelector", { nodeId: base, selector: inner });
  if (!nodeId) throw new Error("no element for " + css);
  return nodeId;
}

async function centre(nodeId) {
  await send("DOM.scrollIntoViewIfNeeded", { nodeId });
  const { model } = await send("DOM.getBoxModel", { nodeId });
  const q = model.content;
  return { x: (q[0] + q[4]) / 2, y: (q[1] + q[5]) / 2 };
}

async function click(nodeId) {
  const { x, y } = await centre(nodeId);
  for (const type of ["mousePressed", "mouseReleased"])
    await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
}

await send("DOM.enable");
// While this connection is open Chrome reports file choosers as Page.fileChooserOpened instead of
// showing the desktop's file dialog (on Linux, xdg-desktop-portal may open a desktop file picker).
// The interception ends when the connection closes, so any click that may open a chooser must go
// through this script.
await send("Page.enable");
await send("Page.setInterceptFileChooserDialog", { enabled: true });
const chooser = { node: null };
const onMsg = ws.onmessage;
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === "Page.fileChooserOpened") chooser.node = m.params.backendNodeId;
  onMsg(ev);
};
let out = "ok";
if (cmd === "upload") {
  // Sets the file on the input directly; works on hidden inputs and opens no dialog.
  await send("DOM.setFileInputFiles", { nodeId: await find(a), files: [b] });
} else if (cmd === "choose") {
  // For sites with no file input until a button is clicked: click it, catch the chooser, fill it.
  await click(await find(a));
  for (let i = 0; i < 50 && !chooser.node; i++) await sleep(100);
  if (!chooser.node) { console.error("no file chooser opened after clicking " + a); process.exit(1); }
  await send("DOM.setFileInputFiles", { backendNodeId: chooser.node, files: [b] });
} else if (cmd === "type") {
  const nodeId = await find(a);
  await click(nodeId);
  try { await send("DOM.focus", { nodeId }); } catch (e) { /* click already focused it (shadow-DOM inputs refuse DOM.focus) */ }
  for (const type of ["keyDown", "keyUp"])
    await send("Input.dispatchKeyEvent", { type, modifiers: 2, key: "a", code: "KeyA", windowsVirtualKeyCode: 65 });
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
  await send("Input.insertText", { text: b });
} else if (cmd === "click") {
  await click(await find(a));
} else if (cmd === "clickxy") {
  // Click at viewport coordinates (a=x, b=y), for controls inside closed or odd shadow DOM.
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
    await send("Input.dispatchMouseEvent", { type, x: +a, y: +b, button: "left", clickCount: 1 });
} else if (cmd === "key") {
  const codes = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, Space: 32 };
  for (const type of ["keyDown", "keyUp"])
    await send("Input.dispatchKeyEvent", { type, key: a, code: a, windowsVirtualKeyCode: codes[a] || 0, text: a === "Enter" ? "\r" : undefined });
} else if (cmd === "shot") {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  (await import("node:fs")).writeFileSync(a, Buffer.from(data, "base64"));
  out = a;
} else if (cmd === "goto") {
  await send("Page.navigate", { url: a });
  await sleep(5000);
} else {
  console.error("unknown command " + cmd);
  process.exit(2);
}
await sleep(300);
ws.close();
console.log(out);
