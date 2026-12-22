// Managed services share one local record. The original generated network is separate.
const teams = ["Orion", "Atlas", "Vega", "Nova"],
  gates = ["A1", "A2", "B1", "B2"];
const stages = ["Scheduled", "Boarding", "Departed", "Arrived"];
const matchesTime = (f, filter) =>
  filter === "All" ||
  (filter === "Morning"
    ? f.time < "12:00"
    : filter === "Afternoon"
      ? f.time >= "12:00" && f.time < "17:00"
      : f.time >= "17:00");
function opsData() {
  return structuredClone(state.ops);
}
async function commit(s, message) {
  s.log.unshift(new Date().toLocaleTimeString() + " · " + message);
  s.log = s.log.slice(0, 50);
  try {
    await request("admin/operations", "PUT", {
      ops: s,
      revision: state.revision,
    });
  } finally {
    await refresh();
  }
}
function published(from, to, date) {
  return opsData().flights.filter(
    (f) =>
      f.from === from &&
      f.to === to &&
      f.date === date &&
      f.status === "Scheduled",
  );
}
function currentGate(t) {
  return (
    opsData().flights.find((f) => f.id === t.id)?.gate ||
    "A" + (Number(t.id.slice(-1)) + 1)
  );
}
function start(f) {
  const offsets = { DXB: "04:00", SIN: "08:00", BKK: "07:00" };
  return (
    Date.parse(f.date + "T" + f.time + ":00+" + (offsets[f.from] || "05:30")) /
    60000
  );
}
function conflict(s, f) {
  if (f.from === f.to) return "Choose two different airports.";
  if (s.fleet.find((a) => a.id === f.plane)?.work)
    return "Aircraft under maintenance.";
  for (const g of s.flights) {
    if (g.id === f.id || g.status === "Arrived") continue;
    const a = start(f),
      b = start(g);
    if (f.gate === g.gate && f.from === g.from && Math.abs(a - b) < 60)
      return "Gate conflict with " + g.id;
    if (a < b + g.minutes + 45 && b < a + f.minutes + 45) {
      if (f.plane === g.plane) return "Aircraft conflict with " + g.id;
      if (f.crew === g.crew) return "Crew conflict with " + g.id;
    }
  }
}
function listOptions(items, value) {
  return items
    .map((x) => `<option ${x === value ? "selected" : ""}>${x}</option>`)
    .join("");
}
function editFlight(id = "", view = 2) {
  const s = opsData(),
    old = s.flights.find((f) => f.id === id);
  const f = old || {
    from: "BLR",
    to: "CCU",
    date: tomorrow,
    time: "13:30",
    price: 4600,
    minutes: 150,
    gate: "B2",
    crew: "Nova",
    plane: "AX-01",
  };
  const field = (name, label, values) =>
    `<label>${label}<select name="${name}">${listOptions(values, f[name])}</select></label>`;
  dialog.innerHTML = `<div class="row"><h2>${id || "Schedule flight"}</h2><button onclick="dialog.close()">Close</button></div><form class="dispatch">
 ${
   old
     ? `<b class="wide">${f.from} → ${f.to} · ${f.date} · ${f.time}</b>`
     : field("from", "Origin", Object.keys(cities)) +
       field("to", "Destination", Object.keys(cities)) +
       `
 <label>Departure date<input type="date" name="date" required min="${tomorrow}" value="${tomorrow}"></label>
 <label>Local time<input type="time" name="time" required value="13:30"></label>
 <label>Minutes<input type="number" name="minutes" min="30" max="900" required value="150"></label>
 <label>Economy fare (₹)<input type="number" name="price" min="100" max="999999" required value="4600"></label>`
 }
 ${field(
   "plane",
   "Aircraft",
   s.fleet.map((a) => a.id),
 )}${field("crew", "Crew team", teams)}${field("gate", "Gate", gates)}
 <output class="wide" role="alert"></output><button class="primary wide">${old ? "Save assignment" : "Publish flight"}</button></form>`;
  dialog.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const latest = opsData(),
      values = Object.fromEntries(new FormData(e.target));
    const x = {
      ...f,
      ...values,
      status: "Scheduled",
      id: id || "AN " + (1 + Math.max(900,...latest.flights.concat(latest.withdrawn||[]).map(f=>Number(f.id.slice(3))))),
    };
    x.minutes = +x.minutes;
    x.price = +x.price;
    const err = conflict(latest, x);
    if (err) {
      const output = dialog.querySelector("output");
      output.textContent = err;
      const plan = suggested(latest, x);
      if (plan && x.from !== x.to) {
        const use = document.createElement("button");
        use.type = "button";
        use.textContent =
          "Use " + plan.plane + " / " + plan.crew + " / " + plan.gate;
        const form = e.target;
        use.onclick = () => {
          for (const key of ["plane", "crew", "gate"])
            form.elements[key].value = plan[key];
          output.textContent = "Suggested assignment loaded. Save to confirm.";
        };
        output.append(use);
      }
      return;
    }
    if (old) {
      const live = latest.flights.find((g) => g.id === id);
      if (live.status !== "Scheduled")
        return alert("Flight has already started boarding.");
      Object.assign(live, x);
    } else latest.flights.push(x);
    await commit(
      latest,
      x.id + " · " + x.plane + " / " + x.crew + " / " + x.gate,
    );
    if (old)
      notify(x.id + " reassigned · Gate " + x.gate + " · " + x.plane, true);
    dialog.close();
    operations(view);
  };
  dialog.showModal();
}
async function service(id) {
  const s = opsData(),
    a = s.fleet.find((x) => x.id === id);
  const busy = s.flights.find((f) => f.plane === id && f.status !== "Arrived");
  if (busy)
    return alert("Reassign " + busy.id + " before opening maintenance.");
  a.work = a.work ? "" : "Routine inspection";
  (s.inspections ||= []).unshift({aircraft:id, date:new Date().toISOString(), status:a.work?"Opened":"Cleared"});
  await commit(
    s,
    id +
      (a.work
        ? " · Inspection opened"
        : " · Inspection logged and returned to service"),
  );
  operations(5);
}
async function advance(id) {
  const s = opsData(),
    f = s.flights.find((x) => x.id === id);
  const next = stages[stages.indexOf(f.status) + 1];
  if (
    !next ||
    !confirm(
      "Move " +
        id +
        " to " +
        next +
        "? This advances the simulation and closes ticket sales.",
    )
  )
    return;
  f.status = next;
  notify(id + " · " + next, true);
  await commit(s, id + " · " + next);
  operations(3);
}
async function addPlane(e) {
  e.preventDefault();
  const s = opsData(),
    id = "AX-" + String(Math.max(0,...s.fleet.concat(s.retired||[]).map(p=>Number(p.id.slice(3)))) + 1).padStart(2, "0");
  s.fleet.push({ id, model: e.target.elements.model.value, work: "" });
  await commit(s, id + " added to fleet");
  operations(5);
}
function operations(i) {
  if (!state.admin) return alert("Administrator access required.");
  const s = opsData(),
    active = state.sales,
    repairs = s.fleet.filter((a) => a.work).length;
  const value = [
    0,
    0,
    money(active.reduce((n, t) => n + t.price, 0)),
    s.flights.filter((f) => f.status === "Boarding").length,
    new Set(s.flights.filter((f) => f.status !== "Arrived").map((f) => f.crew))
      .size,
    repairs,
  ][i];
  const cards = s.flights
    .sort((a, b) => start(a) - start(b))
    .map((f) => {
      const booked = active.filter((t) => t.id === f.id);
      return `<article class="service" data-route="${f.from} ${f.to} ${f.id} ${f.crew} ${f.plane} ${f.gate} ${f.status}">
 <div class="row"><small>${f.id} · ${f.date}</small><b class="badge">${f.status}</b></div>
 <div class="row"><strong>${f.time}　${f.from} → ${f.to}</strong><b>${f.minutes} min</b></div>
 <div class="allocation"><span>Aircraft<b>${f.plane}</b></span><span>Gate<b>${f.gate}</b></span><span>Crew<b>${f.crew}</b></span></div>
 <div class="row"><span>${booked.length} booked · ${booked.filter((t) => t.checked).length} checked in</span>
 ${f.status === "Scheduled" ? `<button onclick="editFlight('${f.id}',${i})">Reassign</button>` : ""}
 ${i === 3 && f.status === "Scheduled" ? `<button onclick="delayFlight('${f.id}')">Delay 30 min</button><button onclick="recovery('${f.id}')">Recovery</button>` : ""}
 ${f.delay ? `<b>+${f.delay} min</b>` : ""}
 ${i === 3 && f.status !== "Arrived" ? `<button class="primary" onclick="advance('${f.id}')">Move to ${stages[stages.indexOf(f.status) + 1]}</button>` : ""}</div></article>`;
    })
    .join("");
  const fleet = [...s.fleet]
    .sort((a, b) => !!b.work - !!a.work)
    .map(
      (a) =>
        `<article class="service"><div class="row"><strong>${a.id}</strong>${a.model}</div><p>${a.work || "In service"} · ${s.flights.filter((f) => f.plane === a.id && f.status !== "Arrived").length} assigned</p><button onclick="service('${a.id}')">${a.work ? "Complete inspection" : "Open inspection"}</button></article>`,
    )
    .join("");
  main.innerHTML = `<div class="row"><small>Operations desk / Revision ${state.revision}</small></div>
 ${labNav()}<section class="control tower"><div><small>${roles[i]}</small><h1>${value}</h1>${["", "", "Ticket sales · all routes", "Flights boarding", "Assigned teams", "Open inspections"][i]}</div>
 <div class="counts">${stages.map((x) => `<div>${x}<strong>${s.flights.filter((f) => f.status === x).length}</strong></div>`).join("")}</div></section>
 <div class="row opsnav">${["Airline admin", "Command centre", "Crew roster", "Fleet & maintenance"].map((x, j) => `<button aria-pressed="${i === j + 2}" onclick="operations(${j + 2})">${x}</button>`).join("")}</div>
 ${
   i === 5
     ? `<h2>Aircraft register</h2><form onsubmit="addPlane(event)"><label>Model<select name="model">${listOptions(["A320", "B737", "A321"])}</select></label><button class="primary">Add aircraft</button></form><div class="board">${fleet}</div>`
     : `
 <div class="row"><h2>${i === 4 ? "Crew assignments" : i === 3 ? "Departure board" : "Managed schedule"}</h2>${i === 2 ? '<button class="primary" onclick="editFlight()">+ New flight</button>' : ""}</div>
 <p>Managed flights only · Local departures · The sample network is separate.</p>
 <div class="row taskbar"><button onclick="finance()">Flight economics ↗</button><button onclick="radar()">Radar ↗</button><input type="search" aria-label="Filter flights" placeholder="Search flight, airport, team, aircraft or gate" oninput="filterBoard(this.value)"></div>
 ${i === 2 || i === 3 ? scheduleView(s) : ""}<div class="board departures">${cards}</div><p id="empty" hidden>No matching flights.</p>`
 }
 <section><h3>Recent activity</h3>${s.log
   .slice(0, 6)
   .map((l) => `<p>${l}</p>`)
   .join("")}</section>${i === 2 ? charts(i, active) : ""}`;
  const day = main.querySelector(".schedule select");
  if (day) timeline(day.value);
}
function filterBoard(q) {
  const items = Array.from(main.querySelectorAll("[data-route]"));
  items.forEach(
    (el) =>
      (el.hidden = !el.dataset.route
        .toLowerCase()
        .includes(q.trim().toLowerCase())),
  );
  document.querySelector("#empty").hidden = items.some((x) => !x.hidden);
}
