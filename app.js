(function () {
  const C = window.SPA_CONDO;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => new Date(s + "T00:00");
  const nice = s => parse(s).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = iso(new Date());

  // Each stay covers the nights from check-in (a) up to, not including, check-out (b).
  let stays = (C.BOOKED || []).map(([a, b, name]) => ({ a, b, name: name || "Booked", s: "booked" }));
  const staysOn = night => stays.filter(r => night >= r.a && night < r.b);
  const isBooked = night => staysOn(night).some(r => r.s === "booked");
  const rangeFree = (a, b) => { for (let n = a; n < b; n = addDays(n, 1)) if (isBooked(n)) return false; return true; };

  let start = null, end = null;
  const view = new Date(); view.setDate(1);
  const firstMonth = new Date(view);

  function render() {
    $("month").textContent = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    $("prev").disabled = view <= firstMonth;
    const box = $("days"); box.innerHTML = "";
    const lead = view.getDay();
    for (let i = 0; i < lead; i++) box.insertAdjacentHTML("beforeend", '<div class="cell blank"></div>');
    const n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= n; d++) {
      const date = new Date(view.getFullYear(), view.getMonth(), d);
      const s = iso(date);
      const cell = document.createElement("button");
      cell.type = "button"; cell.className = "cell";
      const canCheckout = start && !end && s > start && rangeFree(start, s);
      if (s < today) { cell.classList.add("past"); cell.disabled = true; }
      else if (isBooked(s) && !canCheckout) { cell.classList.add("full"); cell.disabled = true; }
      if (s === today) cell.classList.add("today");
      if (s === start || s === end || (start && end && s > start && s < end)) cell.classList.add("pick");
      if (s === start) cell.classList.add("pick-start");
      if (s === end) cell.classList.add("pick-end");

      let html = `<span class="num">${d}</span>`;
      const list = staysOn(s).sort((x, y) => (x.s === "booked" ? -1 : 1) - (y.s === "booked" ? -1 : 1) || (x.a < y.a ? -1 : 1));
      list.slice(0, 2).forEach(r => {
        const first = s === r.a, last = addDays(s, 1) === r.b;
        const showName = first || date.getDay() === 0 || d === 1;
        const cls = ["bar", r.s, first ? "b-start" : "", last ? "b-end" : ""].join(" ");
        const label = showName ? esc(r.name) + (r.s === "req" ? " <em>requested</em>" : "") : "&nbsp;";
        html += `<span class="${cls}" title="${esc(r.name)}: ${nice(r.a)} to ${nice(r.b)}${r.s === "req" ? " (requested)" : ""}">${label}</span>`;
      });
      if (list.length > 2) html += `<span class="more">+${list.length - 2} more</span>`;
      if (s === start && !end) html += `<span class="tag">Arrive</span>`;
      else if (s === end) html += `<span class="tag">Leave</span>`;
      cell.innerHTML = html;
      cell.setAttribute("aria-label", `${nice(s)}${list.length ? ": " + list.map(r => r.name + (r.s === "req" ? " (requested)" : "")).join(", ") : ", open"}`);
      cell.onclick = () => pick(s);
      box.appendChild(cell);
    }
    const tail = (7 - ((lead + n) % 7)) % 7;
    for (let i = 0; i < tail; i++) box.insertAdjacentHTML("beforeend", '<div class="cell blank"></div>');
  }

  function pick(s) {
    if (!start || end || s <= start || !rangeFree(start, s)) { start = isBooked(s) ? null : s; end = null; }
    else end = s;
    updateText(); render();
  }

  function updateText() {
    if (start && end) {
      const nights = Math.round((parse(end) - parse(start)) / 864e5);
      let overlap = false;
      for (let x = start; x < end; x = addDays(x, 1)) if (staysOn(x).length) overlap = true;
      $("hint").innerHTML = "Looks good! Fill in your details below. <a href=\"#\" id=\"clear\">Start over</a>";
      $("picked").innerHTML = `<strong>${nice(start)} – ${nice(end)}</strong> · ${nights} night${nights > 1 ? "s" : ""}` +
        (overlap ? "<br>Heads up: someone has already asked about some of these nights." : "");
      $("clear").onclick = ev => { ev.preventDefault(); start = end = null; updateText(); render(); };
    } else if (start) {
      $("hint").textContent = "Now tap the day you'll leave.";
      $("picked").innerHTML = `Arriving <strong>${nice(start)}</strong>. Now pick your check-out day on the calendar.`;
    } else {
      $("hint").textContent = "Tap the day you'd like to arrive.";
      $("picked").textContent = "Pick your dates on the calendar above.";
    }
  }

  $("prev").onclick = () => { view.setMonth(view.getMonth() - 1); render(); };
  $("next").onclick = () => { view.setMonth(view.getMonth() + 1); render(); };
  $("todayBtn").onclick = () => { view.setTime(firstMonth.getTime()); render(); };

  async function load() {
    updateText(); render();
    if (!C.REQUESTS_URL) return;
    try {
      const r = await fetch(C.REQUESTS_URL + "?t=" + Date.now());
      const data = await r.json();
      for (const e of data.entries || []) {
        if (/declin|cancel/i.test(e.status)) continue;
        stays.push({ a: String(e.checkin).slice(0, 10), b: String(e.checkout).slice(0, 10), name: e.name || "Guest",
          s: /book|reserv|confirm/i.test(e.status) ? "booked" : "req" });
      }
      render();
    } catch (err) { /* calendar still works with BOOKED dates */ }
  }

  $("form").onsubmit = async e => {
    e.preventDefault();
    const msg = $("msg");
    if (!start || !end) { msg.textContent = "Please pick your arrival and departure days on the calendar first."; $("days").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!C.REQUESTS_URL) { msg.textContent = "Online requests aren't switched on yet. Please call or text Shawna or Pat for now."; return; }
    const body = { checkin: start, checkout: end, name: $("name").value.trim(), phone: $("phone").value.trim(), email: $("email").value.trim(), guests: $("guests").value, note: $("note").value.trim() };
    $("send").disabled = true; msg.textContent = "Sending…";
    try {
      // text/plain avoids a CORS preflight, which Google Apps Script doesn't answer.
      const res = await fetch(C.REQUESTS_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
      const text = (await res.text()).trim();
      if (text !== "ok") throw new Error("Unexpected reply: " + text.slice(0, 200));
      stays.push({ a: start, b: end, name: body.name.split(/\s+/)[0], s: "req" });
      msg.textContent = `Thanks, ${body.name.split(/\s+/)[0]}! You're on the calendar as requested. We'll be in touch soon.`;
      $("form").reset(); start = end = null; updateText(); render();
    } catch (err) {
      console.error("Booking request failed", err);
      msg.textContent = "Sorry, your request didn't go through. Please try again, or call or text Shawna or Pat.";
    } finally { $("send").disabled = false; }
  };

  load();
})();
