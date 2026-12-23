# Code

Examples from the working setup, cleaned up for sharing. They assume a Chrome instance started
with `--remote-debugging-port=9229` and a profile that is already logged in. Selectors for each
career site change often, so treat these as building blocks.

| File | What it does |
| --- | --- |
| `cdp.mjs` | Minimal Chrome DevTools Protocol client over Node's built-in WebSocket. |
| `newtab.mjs` | Opens a background tab so it does not steal focus from a captcha tab. |
| `act.mjs` | Trusted clicks, typing, file uploads, screenshots and iframe piercing. |
| `search.js` | Runs inside the LinkedIn tab and fetches result cards for a list of keywords. |
| `li-gate.sh` | One shared clock across agents, with a five-minute pause on HTTP 429. |
| `captcha-wait.sh` | Brings one captcha tab to the front, notifies a human and waits for success text. |
