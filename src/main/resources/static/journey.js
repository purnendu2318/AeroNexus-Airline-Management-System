// Calendar fares are for the whole party on the current leg.
function dateShift(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function calendar(inbound, filter) {
  const r = route(inbound),
    min = inbound ? dateShift(query.date, 1) : tomorrow;
  const first = [dateShift(r.date, -3), min].sort().pop();
  const days = Array.from({ length: 7 }, (_, i) => dateShift(first, i));
  const offers = days.map(
    (date) =>
      Math.min(
        ...data
          .flights({ ...r, date })
          .filter((f) => matchesTime(f, filter))
          .map((f) => f.price),
      ) *
      count *
      (business ? 2 : 1),
  );
  return `<h3>Seven-day fares</h3><div class="dates">${days.map((d, i) => `<button aria-pressed="${r.date === d}" onclick="moveDay('${d}',${inbound},'${filter}')">${new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", month: "short", day: "numeric" })}<b>${isFinite(offers[i]) ? money(offers[i]) : "—"}</b>${isFinite(offers[i]) && offers[i] === Math.min(...offers) ? "Lowest" : ""}</button>`).join("")}</div><p>Lowest fares for the selected time window. ${round && !inbound ? "A later departure may move your return to the next day." : ""}</p>`;
}
function moveDay(date, inbound, filter) {
  if (inbound) back = date;
  else {
    query.date = date;
    if (round && back <= date) back = dateShift(date, 1);
  }
  results(inbound, filter);
}
function journey(t) {
  const wrap = document.createElement("div");
  wrap.className = "journey";
  if (t.plane) {
    const info = document.createElement("h3");
    info.textContent =
      (opsData().flights.find((f) => f.id === t.id)?.plane || t.plane) +
      " · Gate " +
      currentGate(t) +
      " · " +
      opsData().flights.find((f) => f.id === t.id)?.status;
    wrap.append(info);
  }
  const key = (x) => [x.pnr, x.date, x.id, x.seat].join("/");
  const track = document.createElement("button");
  track.textContent = "Track flight";
  track.onclick = () => tracker(t);
  wrap.append(track);
  if (!t.checked) {
    const check = document.createElement("button");
    check.className = "primary";
    check.textContent = "Check in";
    check.onclick = async () => {
      await request("bookings/" + t.pnr + "/change", "POST", {
        id: t.id,
        seat: t.seat,
      });
      await refresh();
      trips();
    };
    wrap.prepend(check);
  } else {
    const pass = document.createElement("article");
    pass.className = "pass";
    pass.innerHTML = `<div><small>AeroNexus / Boarding pass · Demo</small><h2>${t.from} → ${t.to}</h2><b></b><div class="flightmeta">${t.id} · ${t.date} · ${t.time}</div><div class="seatmeta"><div>SEAT<strong>${t.seat}</strong></div><div>GATE<strong>${currentGate(t)}</strong></div><div>CLASS<strong>${t.cabin}</strong></div></div><div>Checked in · Not valid for travel</div></div><div class="qr"></div>`;
    pass.querySelector("b").textContent = t.passenger;
    wrap.prepend(pass);
    new QRCode(pass.querySelector(".qr"), {
      text: "DEMO ONLY/" + key(t),
      width: 180,
      height: 180,
      correctLevel: QRCode.CorrectLevel.M,
    });
  }
  const path = document.createElement("div");
  path.className = "path";
  path.textContent =
    "✓ Booked   →   ✓ Paid   →   " +
    (t.checked ? "✓ Checked in   →   Boarding pending" : "Check-in pending");
  wrap.prepend(path);
  tripTools12(t,wrap);
  extrasPanel(t, wrap);
  return wrap;
}
function tracker(t) {
  dialog.innerHTML = `<small>Simulated flight · ${t.id}</small><h2>${t.from} → ${t.to}</h2><div>Illustrative route · 30 second replay</div>
 <svg viewBox="0 0 320 150" class="radar"><path d="M25 118 Q160 -35 295 118" stroke="#73deee" fill="none" stroke-dasharray="4 5"/><text fill="white" font-size="25" text-anchor="middle" dominant-baseline="central">✈</text></svg>
 <strong></strong><input aria-label="Flight progress" type="range" min="0" max="100" value="0"><div class="row"><button id="play">Play</button><button onclick="dialog.close()">Close</button></div>`;
  const range = dialog.querySelector("input"),
    play = dialog.querySelector("#play");
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = range.value === "100" ? "Replay" : "Play";
  }
  function draw() {
    let p = range.value / 100;
    dialog
      .querySelector("text")
      .setAttribute(
        "transform",
        `translate(${25 + 270 * p} ${118 - 306 * p * (1 - p)}) rotate(${(Math.atan2(612 * p - 306, 270) * 180) / Math.PI})`,
      );
    dialog.querySelector("strong").textContent =
      (p === 1
        ? "Arrived"
        : p > 0.88
          ? "Descending"
          : p > 0.15
            ? "Cruising"
            : p > 0
              ? "Climbing"
              : "At gate") +
      " · " +
      range.value +
      "%";
    if (p === 1) stop();
  }
  range.oninput = () => {
    stop();
    draw();
  };
  play.onclick = () => {
    if (timer) return stop();
    if (range.value === "100") range.value = 0;
    draw();
    play.textContent = "Pause";
    timer = setInterval(() => {
      range.valueAsNumber++;
      draw();
    }, 300);
  };
  dialog.onclose = stop;
  dialog.showModal();
  draw();
}
function charts(i, active) {
  if (![0, 2, 6].includes(i)) return "";
  if (!active.length)
    return "<article>Book a flight to see route and cabin analytics.</article>";
  function plot(title, group, amount) {
    const totals = {};
    for (const t of active) {
      const k = group(t);
      totals[k] = (totals[k] || 0) + (amount ? t.price : 1);
    }
    const max = Math.max(...Object.values(totals));
    return `<article><h3>${title}</h3>${Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(
        ([k, v]) =>
          `<div class="row">${k}<b>${amount ? money(v) : v}</b></div><meter max="${max}" value="${v}"></meter>`,
      )
      .join("")}</article>`;
  }
  return (
    '<div class="grid analytics">' +
    plot("Sales by route", (t) => t.from + " → " + t.to, true) +
    plot("Passengers by cabin", (t) => t.cabin || "Economy", false) +
    plot(
      "Check-in progress",
      (t) => (t.checked ? "Checked in" : "Pending"),
      false,
    ) +
    "</div>"
  );
}
