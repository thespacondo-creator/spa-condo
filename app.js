(function () {
  const C = window.SPA_CONDO;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmt = (d, o) => d.toLocaleDateString("en-US", o);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Build the list of week start dates, starting with the current week.
  const weeks = [];
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() - C.WEEK_START_DAY + 7) % 7));
  for (let i = 0; i < C.WEEKS_AHEAD; i++) { weeks.push(new Date(d)); d.setDate(d.getDate() + 7); }

  let entries = []; // {week, name, note, status}

  function statusOf(w) {
    const mine = entries.filter(e => e.week === w);
    if (C.RESERVED_WEEKS.includes(w) || mine.some(e => /reserved/i.test(e.status))) return { s: "reserved", list: mine.filter(e => /reserved/i.test(e.status)) };
    const req = mine.filter(e => !/declined|cancel/i.test(e.status));
    return req.length ? { s: "requested", list: req } : { s: "open", list: [] };
  }

  function render() {
    const box = $("weeks"); box.innerHTML = "";
    const sel = $("week"); const keep = sel.value; sel.innerHTML = '<option value="">Choose a week</option>';
    let lastMonth = "";
    weeks.forEach(start => {
      const w = iso(start);
      const end = new Date(start); end.setDate(end.getDate() + 7);
      const m = fmt(start, { month: "long", year: "numeric" });
      if (m !== lastMonth) { box.insertAdjacentHTML("beforeend", `<div class="month">${m}</div>`); lastMonth = m; }
      const st = statusOf(w);
      const label = `${fmt(start, { month: "short", day: "numeric" })} to ${fmt(end, { month: "short", day: "numeric" })}`;
      const who = st.list.map(e => esc(e.name) + (e.note ? ` (${esc(e.note)})` : "")).join(", ");
      const el = document.createElement(st.s === "reserved" ? "div" : "button");
      el.className = "week " + st.s;
      el.innerHTML = `<b>${label}</b>${st.s === "open" ? "Open" : st.s === "reserved" ? "Reserved" : "Requested"}${who && st.s === "requested" ? `<span class="who">by ${who}</span>` : ""}`;
      if (st.s !== "reserved") {
        el.type = "button";
        el.onclick = () => { sel.value = w; $("request").scrollIntoView({ behavior: "smooth" }); $("name").focus({ preventScroll: true }); };
        sel.insertAdjacentHTML("beforeend", `<option value="${w}">${label}${st.s === "requested" ? " (already requested)" : ""}</option>`);
      }
      box.appendChild(el);
    });
    sel.value = keep;
  }

  async function load() {
    if (!C.REQUESTS_URL) {
      $("cal-status").textContent = "Requests aren't connected yet, so only reserved weeks set by the owners are shown.";
      render(); return;
    }
    $("cal-status").textContent = "Loading the latest requests…";
    try {
      const r = await fetch(C.REQUESTS_URL + "?t=" + Date.now());
      const data = await r.json();
      entries = (data.entries || []).map(e => ({ week: String(e.week).slice(0, 10), name: e.name || "", note: e.note || "", status: e.status || "Requested" }));
      $("cal-status").textContent = "";
    } catch (err) {
      $("cal-status").textContent = "Couldn't load the latest requests. Showing reserved weeks only.";
    }
    render();
  }

  $("form").onsubmit = async e => {
    e.preventDefault();
    const msg = $("form-msg");
    if (!C.REQUESTS_URL) { msg.textContent = "Requests aren't switched on yet. Please contact the owners directly for now."; return; }
    const body = { week: $("week").value, name: $("name").value.trim(), email: $("email").value.trim(), guests: $("guests").value, note: $("note").value.trim() };
    msg.textContent = "Sending…";
    try {
      // text/plain avoids a CORS preflight, which Google Apps Script doesn't answer.
      await fetch(C.REQUESTS_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
      msg.textContent = "Thanks! Your request is on the calendar. The owners will email you to confirm.";
      $("form").reset();
      entries.push({ week: body.week, name: body.name, note: body.note, status: "Requested" });
      render();
    } catch (err) {
      msg.textContent = "Something went wrong sending your request. Please try again.";
    }
  };

  load();
})();
