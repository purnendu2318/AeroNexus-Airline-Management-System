let spatial = false;
function viewCabin(i) {
  const panel = main.querySelector(".cabin");
  const switcher = document.createElement("button");
  switcher.textContent = spatial ? "2D seat map" : "View 3D cabin";
  switcher.onclick = () => {
    spatial = !spatial;
    choose(i);
  };
  panel.prepend(switcher);
  if (!spatial) return;
  const map = panel.querySelector(".seats");
  map.hidden = true;
  const space = document.createElement("div");
  space.innerHTML =
    '<canvas aria-label="3D seat selection"></canvas><output>Pick a seat</output><label>Rotate cabin<input type="range" min="-3.14" max="3.14" step=".02" value=".32"></label>';
  panel.append(space);
  import("./cabin.js")
    .then((m) => {
      if (space.isConnected) m.cabin(i, space);
    })
    .catch(() => {
      space.textContent = "3D needs WebGL 2. The seat map is available below.";
      map.hidden = false;
    });
}
function extrasPanel(t, wrap) {
  const el = document.createElement("article");
  el.className = "extras";
  const labels = ["Bag drop", "Sorted", "Loaded", "At carousel", "Collected"];
  if (!t.checked && t.cabin === "Economy") {
    el.innerHTML =
      "<b>Complimentary upgrade · Demo</b><p>Automatically assign the first free business seat for this traveller. Your current seat will be released.</p><button>Upgrade automatically</button>";
  } else if (t.checked && t.extra.toLowerCase().includes("bag")) {
    const n = t.scans?.length || 0;
    el.innerHTML = `<small>Bag tag / ${t.pnr} · ${t.id} · ${t.seat}</small><ol class="scan">${labels.map((x, j) => `<li class="${j < n ? "scanned" : ""}">${x}<br>${j < n ? new Date(t.scans[j]).toLocaleTimeString() : "Pending"}</li>`).join("")}</ol>${n < 5 ? "<button>Simulate scan · " + labels[n] + "</button>" : "Bag collected"}`;
  } else return;
  const btn = el.querySelector("button");
  if (btn)
    btn.onclick = async () => {
      if (
        !t.checked &&
        !confirm(
          "Replace this economy seat with the first available business seat?",
        )
      )
        return;
      btn.disabled = true;
      try {
        const result = await request("bookings/" + t.pnr + "/service", "POST", {
          id: t.id,
          seat: t.seat,
          operation: t.checked ? "bag" : "upgrade",
        });
        await refresh();
        notify(
          t.checked
            ? "Bag scan recorded · " + t.id
            : "Upgraded to " + result.seat + " · " + t.id,
        );
        trips();
      } finally {
        btn.disabled = false;
      }
    };
  wrap.append(el);
}
function connections(tickets) {
  const rows = [];
  for (const a of tickets)
    for (const b of tickets) {
      if (
        a.cancelled ||
        b.cancelled ||
        a.to !== b.from ||
        a.from === b.to ||
        a.passenger !== b.passenger
      )
        continue;
      const gap = start(b) - start(a) - (a.minutes || 150);
      if (start(b) <= start(a) || gap > 480) continue;
      rows.push(
        `<article><small>Connection watch · ${a.id} / ${b.id}</small><h3>${a.from} → ${a.to} → ${b.to}</h3>${gap < 60 ? "At risk · " + (60 - gap) + " min short of the demo buffer" : "Within buffer · " + gap + " min to connect"}<p>Estimate uses a 60-minute minimum and 150 minutes for flights without a duration.</p></article>`,
      );
    }
  return rows.join("");
}
const labs = [
  "Terminal",
  "Scenario Builder",
  "Time Machine",
  "Revenue Desk",
  "Engineering",
];
function labNav(){return ""}
function screen(title, html) {
  main.innerHTML = `<div class="row"><button onclick="state.admin?adminHome():dashboard11()">← Workspace</button><small>${state.demo ? "Recruiter preview" : "Meridian / 11"}</small></div><h2 class="display">${title}</h2>${labNav()}${html}`;
  window.scrollTo(0, 0);
}
function lab(i) {
  if (i > 0 && i < 4 && !state.admin) return;
  [terminal, scenario, historyView, revenue][i]();
}
function terminal() {
  const origins = [...new Set(state.ops.flights.map((f) => f.from))];
  screen(
    "Terminal <i>twin.</i>",
    `<label>Airport<select id="airport">${listOptions(origins, origins[0])}</select></label><div id="mapBox"></div><section id="gateBox"></section>`,
  );
  const airport = main.querySelector("#airport");
  function draw() {
    const flights = state.ops.flights.filter(
      (f) => f.from === airport.value && f.status !== "Arrived",
    );
    const box = main.querySelector("#mapBox");
    box.innerHTML = `<section class="terminal"><small>Concept terminal · All scheduled dates</small><div class="tarmac">Runway 09　 ━ ━ ━ ━ ━ ━ ━　 27</div><div class="gates">${gates.map((g) => `<button>${g}<br><small>${flights.filter((f) => f.gate === g).length} flights</small></button>`).join("")}</div><div class="walk">Concourse　 ／　 Security　 ／　 Check-in</div></section>`;
    const buttons = box.querySelectorAll("button");
    buttons.forEach(
      (btn, j) =>
        (btn.onclick = () => {
          buttons.forEach((x) => x.setAttribute("aria-pressed", x === btn));
          const matches = flights
            .filter((f) => f.gate === gates[j])
            .sort((a, b) => start(a) - start(b));
          main.querySelector("#gateBox").innerHTML =
            `<h3>Gate ${gates[j]} · ${airport.value}</h3>` +
            (matches
              .map(
                (f) =>
                  `<div class="row"><p>${f.id}　→　${f.to}　·　${f.date}　${f.time}</p><b>${f.status} · ${state.seats.filter((t) => t.sold && t.id === f.id).length} booked</b></div>`,
              )
              .join("") || "No assignments");
        }),
    );
    buttons[Math.max(0, gates.indexOf(flights[0]?.gate))].click();
  }
  airport.onchange = draw;
  draw();
}
function scenario() {
  const flights = state.ops.flights.filter((f) => f.status === "Scheduled");
  screen(
    "Scenario <i>builder.</i>",
    `<section><h3>What happens if a departure slips?</h3><p>Compare keeping aircraft and crew against reallocating resources. Changes stay in the preview until you explicitly apply a plan.</p>${flights.length ? `<form><label>Flight<select name="service">${flights.map((f) => `<option value="${f.id}">${f.id} · ${f.from} → ${f.to} · ${f.time}</option>`).join("")}</select></label><label>Delay in minutes<select name="minutes">${listOptions([30, 60, 90, 120, 180], 60)}</select></label><button class="primary">Preview impact</button></form>` : "No scheduled flights available."}</section>`,
  );
  const form = main.querySelector("form");
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault();
      recovery(form.elements.service.value, +form.elements.minutes.value);
    };
}
async function historyView() {
  const frames = state.demo
    ? state.frames
    : [
        ...(await request("admin/history")).reverse(),
        { ops: state.ops, revision: state.revision },
      ];
  screen(
    "Time <i>Machine.</i>",
    `<section><small>Schedule history · Read only</small><input aria-label="Revision" type="range" min="0" max="${frames.length - 1}" value="${frames.length - 1}"><button id="replay">Replay</button><div id="frame"></div></section>`,
  );
  const bar = main.querySelector("input"),
    btn = main.querySelector("#replay");
  function draw() {
    const f = frames[+bar.value];
    main.querySelector("#frame").innerHTML =
      `<h3>Revision ${f.revision} · ${f.ops.log[0]}</h3>${f.ops.flights.map((x) => `<article class="row"><b>${x.id} · ${x.from} → ${x.to}</b><span>${x.date} · ${x.time}</span>${x.plane} · ${x.gate} · ${x.status}</article>`).join("")}`;
  }
  bar.oninput = draw;
  draw();
  btn.disabled = frames.length < 2;
  btn.onclick = () => {
    btn.disabled = true;
    bar.value = 0;
    draw();
    const timer = setInterval(() => {
      if (!bar.isConnected || +bar.value >= frames.length - 1) {
        clearInterval(timer);
        btn.disabled = false;
        return;
      }
      bar.valueAsNumber++;
      draw();
    }, 1150);
  };
}
function revenue() {
  const rows = state.sales;
  screen(
    "Revenue <i>desk.</i>",
    `<section class="summary"><small>Active tickets · All services</small><h1>${money(total(rows))}</h1>${rows.length} segments · ${money(Math.round(total(rows) / (rows.length || 1)))} average per segment</section><button onclick="finance()">Model managed-flight costs</button>${charts(2, rows)}<h3>Managed departures</h3>${state.ops.flights
      .map((f) => {
        const group = rows.filter((x) => x.id === f.id);
        return `<article class="row"><b>${f.id} · ${f.from} → ${f.to}</b><span>${group.length} sold · ${group.filter((x) => x.upgraded).length} upgrades</span><strong>${money(total(group))}</strong></article>`;
      })
      .join("")}`,
  );
}
