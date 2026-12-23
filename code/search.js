(async () => {
  const ta = document.createElement("textarea");
  const toText = (s) => {
    ta.innerHTML = s
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|li|h[1-6]|div|tr|ul|ol|span|figure)>/gi, "\n")
      .replace(/<[^>]+>/g, "");
    return ta.value.replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  };
  const qs = window.__queries;
  const out = [];
  for (const q of qs) {
    const base = "https://www.linkedin.com/flagship-web/jobs/search-results?keywords=" + encodeURIComponent(q.kw) + "&geoId=" + (q.geo || "104243116%2C105794488") + (q.tpr ? "&f_TPR=" + q.tpr : "") + (q.wt ? "&f_WT=" + q.wt : "");
    const starts = q.starts || [0];
    for (const start of starts) {
      const res = await fetch(base + "&start=" + start, { credentials: "include" });
      const html = await res.text();
      const hits = [...html.matchAll(/componentkey="job-card-component-ref-(\d+)"/g)];
      const order = [];
      const first = new Map();
      for (const m of hits) if (!first.has(m[1])) { first.set(m[1], m.index); order.push(m[1]); }
      const rows = order.map((id, i) => {
        const from = first.get(id);
        const to = i + 1 < order.length ? first.get(order[i + 1]) : from + 6000;
        const txt = toText(html.slice(from, Math.min(to, from + 6000)).replace(/^[^>]*>/, ""));
        return { id, text: txt.split("\n").map((s) => s.trim()).filter((s) => s && s.length < 160).slice(0, 7) };
      });
      const total = (html.match(/([\d,]+)\+? results/) || [])[1] || null;
      out.push({ kw: q.kw, start, status: res.status, total, n: rows.length, rows });
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return JSON.stringify(out, null, 1);
})()
