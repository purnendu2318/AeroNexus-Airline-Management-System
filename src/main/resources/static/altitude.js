const stories = [
  [
    "CCU",
    "Kolkata",
    "Follow the Hooghly past the Howrah Bridge, then wander the book stalls of College Street.",
    "The river city",
  ],
  [
    "DXB",
    "Dubai",
    "Cross the creek by abra before the evening lights come on along the downtown skyline.",
    "City of light",
  ],
  [
    "SIN",
    "Singapore",
    "Walk beneath the Supertrees at dusk and finish with dinner at a hawker centre.",
    "Garden after dark",
  ],
];
function feature(i) {
  const [code, city, copy, title] = stories[i];
  document.querySelector(".feature").innerHTML =
    `<div class="stamp" style="background-position:${i * 50}% center"></div><div><small>FIELD NOTES　/　0${i + 1}</small><h3>${city} <i>· ${code}</i></h3><div>${title}</div></div><div class="arrows"><button aria-label="Previous destination" onclick="feature(${(i + 2) % 3})">←</button><button aria-label="Next destination" onclick="feature(${(i + 1) % 3})">→</button></div>`;
}
function postcard(i) {
  const [code, city, copy, title] = stories[i],
    price = Math.min(
      ...data
        .flights({ from: "BLR", to: code, date: tomorrow })
        .map((f) => f.price),
    );
  return `<article class="postcard"><div style="background-position:${50 * i}% center"><small>0${i + 1}　/　${code}</small><h3>${city}</h3></div><p>${copy}</p><button onclick="round=business=false;count=1;query={from:'BLR',to:'${code}',date:tomorrow};results()">From ${money(price)}　↗</button></article>`;
}
function swap() {
  const el = main.querySelector("form").elements;
  [el.from.value, el.to.value] = [el.to.value, el.from.value];
}
function step(n) {
  return `<div class="steps">${["Flights", "Seats", "Review", "Ticket"].map((s, j) => `<span class="${j <= n ? "done" : ""}">0${j + 1}　${s}</span>`).join("")}</div>`;
}
function results(inbound = false, filter = "All", sort = "Time") {
  if (hold) releaseHold();
  const r = route(inbound);
  const matches = fares(inbound)
    .map((f, i) => ({ ...f, i }))
    .filter((f) => matchesTime(f, filter))
    .sort((a, b) =>
      sort === "Time" ? a.time.localeCompare(b.time) : a.price - b.price,
    );
  const best = Math.min(...matches.map((f) => f.price));
  main.innerHTML =
    step(0) +
    `<div class="row"><button onclick="${inbound ? "results()" : "home()"}">← ${inbound ? "Outbound" : "Change search"}</button><small>${inbound ? "Return" : "Outbound"} / ${count} traveller(s)</small></div>
 <h2 class="display">${cities[r.from]} <i>to ${cities[r.to]}</i></h2>
 <section class="farestrip">${calendar(inbound, filter)}</section>
 <div class="row filters"><button class="primary" onclick="compare12(${inbound},'${filter}')">Compare flights</button><b>${matches.length} departures · ${r.date}</b><label>Departure<select onchange="results(${inbound},this.value,'${sort}')">${listOptions(["All", "Morning", "Afternoon", "Evening"], filter)}</select></label><label>Sort by<select onchange="results(${inbound},'${filter}',this.value)">${listOptions(["Time", "Price"], sort)}</select></label></div>
 ${
   matches
     .map(
       (f) => `<section class="row flightrow">
 <div class="operator"><span>✈︎</span><div><b>${f.id}</b><div>${f.cabin}</div></div></div>
 <div><strong>${f.time}</strong>${f.from} · Local</div>
 <div class="direct">${Math.floor(duration12(f)/60)}h ${duration12(f)%60}m${f.minutes?"":" est."} · Nonstop<div>━━━━　✈︎　━━━━</div></div>
 <div><strong>${arrival12(f)}</strong>${f.to} · Local</div>
 <div class="quote"><small>${f.price === best ? "Lowest fare" : f.markup ? "Demand +" + f.markup + "%" : "Party total"}</small><strong>${money(f.price * count)}</strong></div>
 <button class="primary" onclick="selectFlight(${inbound},${f.i})">Select →</button></section>`,
     )
     .join("") || "<article>No departures in this window. Try All.</article>"
 }
 <p>Prices cover everyone on this leg. Each booked seat adds 2% to the base fare, up to 30%.</p>`;
  window.scrollTo(0, 0);
}
function seatGroup(i) {
  const buttons = [
    ...main.querySelectorAll(".seats button:not(:disabled)"),
  ].map((b) => b.textContent);
  const sets = buttons
    .map((_, j) => buttons.slice(j, j + count))
    .filter((a) => a.length === count);
  if (!sets.length) return alert("Too few seats available for this party.");
  function score(a) {
    const rows = a.map((x) => parseInt(x)),
      letters = a.map((x) => "ABCDEF".indexOf(x.at(-1)));
    return (
      (Math.max(...rows) - Math.min(...rows)) * 100 +
      Math.max(...letters) -
      Math.min(...letters) +
      (Math.min(...letters) < 3 && Math.max(...letters) >= 3 ? 5 : 0)
    );
  }
  chosen[i] = sets.sort((a, b) => score(a) - score(b))[0];
  choose(i);
}
function renderCabin(i, f, html) {
  const y = window.scrollY,
    repeat = !!main.querySelector(".cabin");
  main.innerHTML =
    step(1) +
    `<button onclick="${i ? "choose(0)" : "results()"}">← Back</button>
 <div class="seatpage"><aside><small>Leg ${i + 1} of ${legs.length}　 /　 ${f.id}</small><h2 class="display">Choose <i>your seat.</i></h2>
 <section><div class="row"><strong>${f.from}　 →　 ${f.to}</strong><small>${f.cabin}</small></div><p>${f.date}　·　${f.time}</p>
 <p>Windows A and F · Aisle C and D<br>Faded seats are unavailable.</p>
 <button onclick="seatGroup(${i})">Suggest ${count > 1 ? "group seating" : "a seat"} ↗</button><hr>
 ${Array.from({ length: count }, (_, j) => `<div class="row"><p>Passenger 0${j + 1}</p><strong>${chosen[i][j] || "—"}</strong></div>`).join("")}
 <button class="primary" ${chosen[i].length !== count ? "disabled" : ""} onclick="${i + 1 < legs.length ? "choose(1)" : "beginCheckout()"}">Continue</button></section></aside>
 <section class="cabin"><small>↑　Front of cabin</small><div class="seats">${html}</div></section></div>`;
  viewCabin(i);
  if (state.demo) {
    main.querySelector("button").onclick = tour;
    main.querySelector(".seatpage .primary").disabled = false;
    main.querySelector(".seatpage .primary").onclick = tour;
    main.querySelector(".seatpage .primary").textContent = "Back to tour";
  }
  window.scrollTo(0, repeat ? y : 0);
}
function countDown() {
  const el = document.querySelector("#until");
  function tick() {
    if (!el?.isConnected || !hold) return;
    const seconds = Math.max(0, Math.ceil((hold.expires - Date.now()) / 1000));
    el.textContent = seconds
      ? "Seat hold　 /　" +
        Math.floor(seconds / 60) +
        ":" +
        String(seconds % 60).padStart(2, "0") +
        " remaining"
      : "Hold expired · Return to seats";
    if (seconds) setTimeout(tick, 1000);
    else main.querySelector("form button").disabled = true;
  }
  tick();
}

// Rank valid allocations by the number of resources changed.
function suggested(s, f) {
  const choices = [];
  for (const a of s.fleet.filter((a) => !a.work))
    for (const crew of teams)
      for (const gate of gates) {
        const x = { ...f, plane: a.id, crew, gate };
        if (!conflict(s, x)) choices.push(x);
      }
  const cost = (x) =>
    Number(x.plane !== f.plane) * 4 +
    Number(x.crew !== f.crew) * 2 +
    Number(x.gate !== f.gate);
  return choices.sort((a, b) => cost(a) - cost(b))[0];
}
function shiftFlight(f, minutes) {
  const d = new Date(f.date + "T" + f.time + "Z");
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  if (d.toISOString().slice(0, 10) !== f.date) return false;
  f.time = d.toISOString().slice(11, 16);
  f.delay = (f.delay || 0) + minutes;
  return true;
}
function simulate(id, minutes, swapResources) {
  const s = opsData(),
    flights = s.flights
      .filter((f) => f.status !== "Arrived")
      .sort((a, b) => start(a) - start(b));
  const f = flights.find((x) => x.id === id);
  if (f?.status !== "Scheduled" || !shiftFlight(f, minutes)) return;
  if (swapResources) {
    const replacement = suggested(s, f);
    if (!replacement) return;
    Object.assign(f, replacement);
  } else {
    for (let j = flights.indexOf(f) + 1; j < flights.length; j++) {
      const x = flights[j];
      let next = start(x);
      for (const y of flights.slice(0, j)) {
        if (y.from === x.from && y.gate === x.gate)
          next = Math.max(next, start(y) + 60);
        if (x.crew === y.crew || x.plane === y.plane)
          next = Math.max(next, start(y) + y.minutes + 45);
      }
      if (
        next > start(x) &&
        (x.status !== "Scheduled" || !shiftFlight(x, next - start(x)))
      )
        return;
    }
  }
  if (flights.some((x) => conflict(s, x))) return;
  const changed = flights.filter(
    (x) => x.time !== state.ops.flights.find((y) => y.id === x.id).time,
  );
  return { s, changed };
}
function recovery(id, minutes = 30) {
  const f = state.ops.flights.find((x) => x.id === id);
  dialog.className = "planning";
  dialog.innerHTML = `<div class="row"><small>Recovery preview / ${id}</small><button onclick="dialog.close()">Close</button></div><h2 class="display">${f.from} <i>to ${f.to}</i></h2><label>Simulated delay<select onchange="recovery('${id}',+this.value)">${[30, 60, 90, 120, 180].map((n) => `<option value="${n}" ${minutes === n ? "selected" : ""}>${n} minutes</option>`).join("")}</select></label><p>Compare the impact before saving. Times are local. Overnight changes are excluded.</p>`;
  for (const swap of [false, true]) {
    const plan = simulate(id, minutes, swap);
    const block = document.createElement("article");
    block.innerHTML =
      "<h3>" +
      (swap
        ? "Find available resources"
        : "Keep assignments and shift later departures") +
      "</h3>";
    if (!plan) block.append("No feasible same-day plan under the demo rules.");
    else {
      const { s, changed } = plan;
      const impact = state.sales.filter((t) =>
        changed.some((x) => x.id === t.id),
      ).length;
      block.insertAdjacentHTML(
        "beforeend",
        `<small>${changed.length} affected flight(s) · ${impact} ticket(s)</small>${changed.map((x) => `<p>${x.id}　${state.ops.flights.find((y) => y.id === x.id).time} → <b>${x.time}</b> · ${x.plane} / ${x.crew} / ${x.gate}</p>`).join("")}<button class="primary">Apply plan</button>`,
      );
      block.querySelector("button").onclick = async (e) => {
        if (state.demo) {
          state.ops = s;
          state.revision++;
          state.frames.push({
            ops: structuredClone(s),
            revision: state.revision,
          });
          dialog.close();
          historyView();
          return;
        }
        if (!confirm("Save these changes to the shared simulation?")) return;
        e.target.disabled = true;
        const msg = changed.map((x) => x.id + " now " + x.time).join(", ");
        try {
          await commit(s, msg);
          notify(msg, true);
          operations(3);
        } finally {
          dialog.close();
        }
      };
    }
    dialog.append(block);
  }
  dialog.onclose = () => {
    dialog.className = "";
    dialog.onclose = null;
  };
  if (!dialog.open) dialog.showModal();
}
function finance() {
  const s = state.ops,
    active = state.sales;
  dialog.className = "planning";
  dialog.innerHTML = `<div class="row"><small>Finance / managed flights</small><button onclick="dialog.close()">Close</button></div><h2 class="display">Flight <i>economics.</i></h2><p>Adjust the fictional cost assumptions. Revenue includes active ticket extras. All figures in INR.</p><div class="grid"><label>Fixed per departure<input min="0" max="10000000" type="number" value="25000"></label><label>Per flight minute<input min="0" max="100000" type="number" value="650"></label><label>Per delay minute<input min="0" max="100000" type="number" value="300"></label></div><div id="accounts"></div>`;
  function draw() {
    const [base, rate, delay] = [...dialog.querySelectorAll("input")].map((x) =>
      Math.round(Math.min(+x.max, Math.max(0, +x.value))),
    );
    const entries = s.flights.map((f) => {
      const revenue = total(active.filter((t) => t.id === f.id)),
        cost = base + rate * f.minutes + delay * (f.delay || 0);
      return { f, revenue, cost };
    });
    const rev = entries.reduce((a, b) => a + b.revenue, 0),
      cost = entries.reduce((a, b) => a + b.cost, 0);
    dialog.querySelector("#accounts").innerHTML =
      `<section class="summary"><small>Modelled net result</small><h2>${money(rev - cost)}</h2>Sales ${money(rev)} · Costs ${money(cost)}</section>${entries.map(({ f, revenue, cost }) => `<article><div class="row"><b>${f.id} · ${f.from} → ${f.to}</b><strong>${money(revenue - cost)}</strong></div><meter value="${revenue}" max="${Math.max(cost, revenue, 1)}"></meter>Revenue ${money(revenue)} / Cost ${money(cost)} · ${Math.ceil(Math.max(0, cost - revenue) / f.price)} more base fares to break even</article>`).join("")}`;
  }
  dialog.querySelectorAll("input").forEach((x) => (x.oninput = draw));
  draw();
  dialog.onclose = () => {
    dialog.className = "";
    dialog.onclose = null;
  };
  dialog.showModal();
}
function scheduleView(s) {
  const dates = [
    ...new Set(
      s.flights.flatMap((f) =>
        [start(f), start(f) + f.minutes - 1].map((m) =>
          new Date(m * 60000).toISOString().slice(0, 10),
        ),
      ),
    ),
  ].sort();
  return `<section class="schedule"><div class="row"><div><small>Aircraft rotation　 /　 UTC</small><h3>Fleet timeline</h3></div><select aria-label="Timeline date" onchange="timeline(this.value)">${listOptions(dates, dates[0])}</select></div><div id="timeline"></div></section>`;
}
function timeline(date) {
  if (!date) return;
  const midnight = Date.parse(date + "T00:00:00Z") / 60000;
  const list = state.ops.flights.filter(
    (f) => start(f) < midnight + 1440 && start(f) + f.minutes > midnight,
  );
  const bar = (f) => {
    const begin = Math.max(0, start(f) - midnight),
      end = Math.min(1440, start(f) - midnight + f.minutes);
    return `<button style="left:${begin / 14.4}%;width:${(end - begin) / 14.4}%" title="${f.id} · ${f.from} → ${f.to}" onclick="document.querySelector('[type=search]').value='${f.id}';filterBoard('${f.id}');main.querySelector('.board').scrollIntoView({block:'center'})">${f.id.replace("AN ", "")}</button>`;
  };
  document.querySelector("#timeline").innerHTML =
    `<div class="ticks">${["00", "04", "08", "12", "16", "20", "24"].map((v) => "<span>" + v + "</span>").join("")}</div>` +
    state.ops.fleet
      .map(
        (a) =>
          `<div class="rotation"><span>${a.id}</span><div>${
            a.work
              ? "<em>Inspection</em>"
              : list
                  .filter((f) => f.plane === a.id)
                  .map(bar)
                  .join("")
          }</div></div>`,
      )
      .join("");
}
