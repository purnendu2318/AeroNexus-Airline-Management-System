const covers12 = [
  ["coast.png", "FLIGHTS ACROSS ASIA", "The world", "awaits.", "GOI", "Goa"],
  [
    "singapore.png",
    "SINGAPORE　 /　 SIN",
    "After",
    "sunset.",
    "SIN",
    "Singapore",
  ],
  [
    "summit.png",
    "ACROSS THE HIMALAYAS",
    "Above",
    "the clouds.",
    "DEL",
    "Delhi",
  ],
];
function cover12(i) {
  const el = main.querySelector(".cover11"),
    [photo, label, title, italic, to, name] = covers12[i];
  el.style.backgroundImage =
    "linear-gradient(90deg,#04173388,transparent 75%),url(" + photo + ")";
  el.innerHTML = `<div class="title12"><small>0${i + 1}　──　 ${label}</small><h1>${title}<br><i>${italic}</i></h1><div class="controls12"><button aria-label="Previous story" onclick="cover12(${(i + 2) % 3})">←</button><button aria-label="Next story" onclick="cover12(${(i + 1) % 3})">→</button><span>0${i + 1}　 /　 03</span></div></div><button class="legend11" onclick="spotlight12('${to}')">Explore ${name}　↘</button>`;
}
function spotlight12(to) {
  const f = main.querySelector(".search form").elements;
  if (f.from.value === to) f.from.value = "BLR";
  f.to.value = to;
  f.date.focus({ preventScroll: true });
  main.querySelector(".search").scrollIntoView({ block: "center" });
}
function duration12(f) {
  return (
    f.minutes ||
    Math.round(
      30 + (geo.geoDistance(airports[f.from], airports[f.to]) * 6371) / 12,
    )
  );
}
function arrival12(f) {
  const d = new Date(
    (start(f) +
      duration12(f) +
      ({ SIN: 480, DXB: 240, BKK: 420 }[f.to] || 330)) *
      60000,
  ).toISOString();
  return d.slice(11, 16) + (d.slice(0, 10) > f.date ? " +1 day" : "");
}
function compare12(inbound, filter) {
  const rows = fares(inbound)
    .map((f, i) => ({ ...f, i }))
    .filter((f) => matchesTime(f, filter))
    .sort((a, b) => a.price - b.price);
  dialog.className = "compare12";
  dialog.innerHTML = `<div class="row"><h2>Compare departures</h2><button onclick="dialog.close()">Close</button></div><p>Local times · ${route(inbound).date} · ${count} traveller(s) · ${business ? "Business" : "Economy"}</p><div class="choices12">${rows.map((f, j) => `<article><small>${f.id}　 ${j === 0 ? "BEST FARE" : ""}</small><h3>${f.time} → ${arrival12(f)}</h3><p>${f.from} → ${f.to}</p><p>${Math.floor(duration12(f) / 60)}h ${duration12(f) % 60}m${f.minutes ? "" : " est."}</p><b>${money(f.price * count)}</b><p>${f.price === rows[0].price ? "Lowest fare" : money(count * (f.price - rows[0].price)) + " more"}</p><button class="primary" onclick="dialog.close();selectFlight(${inbound},${f.i})">Choose ${f.id}</button></article>`).join("")}</div><p>Network service durations are estimates. Final availability is checked at seat selection.</p>`;
  dialog.showModal();
}
function tripTools12(t, wrap) {
  const cal = document.createElement("button");
  cal.textContent = "Add to calendar";
  cal.onclick = () => calendar12(t);
  wrap.append(cal);
  const live = state.ops.flights.find((f) => f.id === t.id);
  if (!t.checked && (!live || live.status === "Scheduled")) {
    const change = document.createElement("button");
    change.textContent = "Change seat";
    change.onclick = () => seat12(t);
    wrap.append(change);
  }
}
function calendar12(t) {
  const fmt = (ms) =>
    new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AeroNexus//Meridian 12//EN",
    "BEGIN:VEVENT",
    "UID:" +
      t.pnr +
      "-" +
      t.id.replace(" ", "") +
      "-" +
      t.seat +
      "@aeronexus.invalid",
    "DTSTAMP:" + fmt(Date.now()),
    "DTSTART:" + fmt(start(t) * 60000),
    "DTEND:" + fmt((start(t) + duration12(t)) * 60000),
    "SUMMARY:Demo flight " + t.id + " " + t.from + " to " + t.to,
    "LOCATION:" + cities[t.from] + " gate " + currentGate(t),
    "DESCRIPTION:Simulation only. Recheck gate and time before departure.",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  download9(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
    t.id.replace(" ", "") + ".ics",
  );
}
function seat12(t) {
  const business = t.cabin === "Business";
  let seat = "";
  dialog.className = "change12";
  dialog.innerHTML = `<div class="row"><h2>Change seat</h2><button onclick="dialog.close()">Close</button></div><p>${t.id} · ${t.cabin} · Current seat ${t.seat}</p><div class="chairs12"></div><p id="choice12">Choose an available seat at no extra charge.</p><button class="primary" id="save12" disabled>Confirm seat</button>`;
  for (let r = business ? 11 : 1; r <= (business ? 14 : 10); r++)
    for (const c of "ABC DEF") {
      const k = r + c;
      if (c === " ") {
        dialog
          .querySelector(".chairs12")
          .append(document.createElement("span"));
        continue;
      }
      const b = document.createElement("button");
      b.textContent = k;
      b.disabled =
        ["2B", "4F", "6A", "7C"].includes(k) ||
        state.seats.some(
          (s) => s.date === t.date && s.id === t.id && s.seat === k,
        );
      if (t.seat === k) b.className = "current12";
      b.onclick = () => {
        seat = k;
        dialog
          .querySelectorAll(".chairs12 button")
          .forEach((x) => x.setAttribute("aria-pressed", x === b));
        by9("choice12").textContent = t.seat + " → " + k;
        by9("save12").disabled = false;
      };
      dialog.querySelector(".chairs12").append(b);
    }
  by9("save12").onclick = async () => {
    by9("save12").disabled = true;
    try {
      await request("bookings/" + t.pnr + "/service", "POST", {
        id: t.id,
        seat: t.seat,
        operation: "move",
        nextSeat: seat,
      });
      dialog.close();
      await refresh();
      notify(t.id + " · Seat changed to " + seat);
      trips();
    } catch (e) {
      dialog.close();
      await refresh();
      trips();
      alert(e.message);
    }
  };
  dialog.showModal();
}
function updates12(all = false) {
  const rows = (state.events || []).filter(
    (e) =>
      all ||
      (!e.confirmed &&
        active9().some((t) => t.pnr === e.pnr && t.id === e.flight)),
  );
  if (!rows.length) return "";
  return `<section class="updates12"><small>FLIGHT UPDATES　 /　 ${rows.length}</small>${rows.map((e) => `<article class="row"><div><strong>${esc9(e.flight)} · ${esc9(e.summary)}</strong><p>${esc9(e.pnr)} · ${new Date(e.sent).toLocaleString()}</p></div>${e.confirmed ? "<b>Confirmed</b>" : `<button data-update="${e.id}" onclick="ack12(this)">Acknowledge</button>`}</article>`).join("")}</section>`;
}
async function ack12(b) {
  const id = b.dataset.update;
  b.disabled = true;
  try {
    await request("updates/" + id, "PUT");
    const ev = state.events.find((e) => e.id === id);
    if (ev) ev.confirmed = Date.now();
    b.textContent = "Confirmed";
    updateBadge();
  } catch (e) {
    b.disabled = false;
    throw e;
  }
}
async function impact12() {
  const events = await request("admin/impact");
  frame9(
    "Passenger updates",
    `<article class="table11"><div class="row"><div><small>AWAITING CONFIRMATION</small><h2>${events.filter((e) => !e.confirmed).length} of ${events.length} updates</h2></div><button onclick="impact12()">Refresh</button><button id="export12">Export CSV</button></div>
 <p>Gate, departure time and status changes appear in passenger accounts. Each row covers one change notice for an active booking.</p>
 <div class="row"><input id="find12" type="search" placeholder="Flight or booking reference"><select id="filter12" aria-label="Confirmation status"><option>All</option><option>Pending</option><option>Confirmed</option></select></div><div id="table12"></div></article>`,
  );
  function draw() {
    const head = ["Flight", "Booking", "Update", "Created", "Status"],
      rows = events
        .map((e) => [
          e.flight,
          e.pnr,
          e.summary,
          new Date(e.sent).toLocaleString(),
          e.confirmed ? "Confirmed" : "Pending",
        ])
        .filter(
          (r) =>
            (r[0] + r[1])
              .toLowerCase()
              .includes(by9("find12").value.toLowerCase()) &&
            (by9("filter12").value === "All" || r[4] === by9("filter12").value),
        );
    by9("table12").innerHTML = table11(
      head,
      rows.map((r) => r.map(esc9)),
    );
    by9("export12").onclick = () => csv9([head, ...rows], "passenger-updates");
  }
  by9("find12").oninput = by9("filter12").onchange = draw;
  draw();
}
function explore12(from = query.from, date = tomorrow, budget = 20000) {
  const deals = Object.keys(cities)
    .filter((to) => from !== to)
    .map(
      (to) =>
        data.flights({ from, to, date }).sort((a, b) => a.price - b.price)[0],
    )
    .filter((f) => f.price <= budget)
    .sort((a, b) => a.price - b.price);
  if (deals.length) radar(deals);
  else
    frame9(
      "Explore by budget",
      "<p>No fares under this limit. Try another date or raise your budget.</p>",
    );
  main.insertAdjacentHTML(
    "afterbegin",
    `<form class="explore12"><label>From<select name="airport">${options(from)}</select></label><label>Departure<input type="date" name="day" value="${date}" min="${tomorrow}" required></label><label>Max fare (₹)<input type="number" name="budget" min="1" max="999999" value="${budget}" required></label><button class="primary">Update map</button><small>${deals.length} matches · One way · Economy</small></form>`,
  );
  main.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    explore12(v.airport, v.day, +v.budget);
  };
}
function bookDeal12(f) {
  query = { from: f.from, to: f.to, date: f.date };
  business = round = false;
  back = "";
  count = 1;
  results(false, "All", "Price");
}
function fareGrid12() {
  const form = main.querySelector(".search form");
  if (!form.reportValidity()) return;
  const v = Object.fromEntries(new FormData(form));
  if (v.from === v.to) return alert("Choose different airports");
  const rates = Array.from({ length: 28 }, (_, i) => {
    const date = dateShift(v.date, i),
      flights = data.flights({ from: v.from, to: v.to, date });
    return {
      date,
      price:
        Math.min(...flights.map((f) => f.price)) *
        Number(v.count) *
        (v.cabin === "Business" ? 2 : 1),
    };
  });
  const low = Math.min(...rates.map((r) => r.price));
  dialog.className = "compare12";
  dialog.innerHTML = `<div class="row"><h2>${v.from} → ${v.to}</h2><button onclick="dialog.close()">Close</button></div><p>28 departure dates · ${v.count} traveller(s) · ${v.cabin} · Outbound fares only</p><div class="dates12">${rates.map((r) => `<button data-date="${r.date}" class="${r.price === low ? "low12" : ""}">${new Date(r.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}<b>${money(r.price)}</b></button>`).join("")}</div><p>Lowest fare in green · ${money(low)}. Select a day to update your search.</p>`;
  dialog.querySelectorAll("[data-date]").forEach(
    (b) =>
      (b.onclick = () => {
        form.elements.date.value = b.dataset.date;
        syncDates();
        dialog.close();
        form.requestSubmit();
      }),
  );
  dialog.showModal();
}
