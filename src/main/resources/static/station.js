const desk11 = [
  ["Overview", adminHome],
  ["Flights", () => operations(3)],
  ["Routes & airports", dispatch9],
  ["Bookings", bookings11],
  ["Passengers", manifest9],
  ["People & fleet", people9],
  ["Maintenance", maintenance11],
  ["Revenue", revenue11],
  ["Expense forecast", ceo9],
  ["Support", help11],
  ["Activity", log9],
  ["Settings", settings11],
  ["Passenger updates", () => impact12()],
];
function staffNav11() {
  document.body.classList.add("signed11");
  nav.innerHTML =
    '<button id="fold11" aria-label="Toggle sidebar" onclick="document.body.classList.toggle(\'fold11\')">☰</button>' +
    desk11
      .map(
        ([label], i) =>
          `${[0, 5, 7, 9].includes(i) ? "<small>" + { 0: "Operations", 5: "Resources", 7: "Finance", 9: "Service" }[i] + "</small>" : ""}<button data-page="${i}" title="${label}" onclick="navigate11(${i})"><span aria-hidden="true">${["◫", "✈︎", "◎", "▤", "♙", "◈", "◇", "▥", "◒", "✉", "≋", "⚙", "◉"][i]}</span><em>${label}</em></button>`,
      )
      .join("") +
    '<button onclick="logout()" title="Sign out"><span aria-hidden="true">↪</span><em>Sign out</em></button>';
  document.body.classList.toggle("compact11", localStorage.compact11 === "yes");
}
async function navigate11(i) {
  await refresh();
  nav
    .querySelectorAll("[data-page]")
    .forEach((b) =>
      b.setAttribute("aria-current", +b.dataset.page === i ? "page" : "false"),
    );
  await desk11[i][1]();
  scrollTo(0, 0);
}
function adminHome() {
  if (!state.admin) return;
  nav
    .querySelectorAll("[data-page]")
    .forEach((b) =>
      b.setAttribute("aria-current", +b.dataset.page === 0 ? "page" : "false"),
    );
  const s = state.ops,
    tickets = state.sales,
    ready = s.fleet.filter((a) => !a.work).length,
    flights = s.flights;
  main.innerHTML = `<div class="row"><div><small>AERONEXUS　 /　 OPERATIONS</small><h1>Network overview</h1></div><div><button onclick="navigate11(0)">↻ Refresh</button> <button class="primary" onclick="editFlight()">＋ New flight</button></div></div>
 <div class="kpi11">${[
   ["Managed flights", flights.length, 1],
   ["Active tickets", tickets.length, 4],
   ["Net ticket sales", money(total(tickets)), 7],
   ["Available aircraft", ready + " / " + s.fleet.length, 6],
 ]
   .map(
     ([label, value, page]) =>
       `<button onclick="navigate11(${page})">${label} →<strong>${value}</strong></button>`,
   )
   .join("")}</div>
 <div class="split11"><article><div class="row"><h2>Route network</h2><button onclick="radar()">Open globe →</button></div><div id="map11"></div><select aria-label="Map flight" id="route11">${flights.map((f, i) => `<option value="${i}">${f.id} · ${f.from} → ${f.to} · ${f.time}</option>`).join("")}</select></article>
 <article><div class="row"><h2>Operations watch</h2><small>REV ${state.revision}</small></div>
 ${[
   ["Flight delays", flights.filter((f) => f.delay).length, 1],
   ["Aircraft under inspection", s.fleet.length - ready, 6],
   ["Boarding now", flights.filter((f) => f.status === "Boarding").length, 1],
   ["Checked-in tickets", tickets.filter((t) => t.checked).length, 4],
 ]
   .map(
     ([l, n, i]) =>
       `<button class="watch11" onclick="navigate11(${i})">${l}<b>${n}　›</b></button>`,
   )
   .join("")}
 <button class="watch11" onclick="navigate11(12)">Passenger updates <b>Review ›</b></button><p>Last refresh　${new Date().toLocaleTimeString()}</p><button onclick="lab(1)">Review delay scenarios →</button></article></div>
 <article class="table11"><div class="row"><h2>Departure schedule</h2><input id="find11" type="search" placeholder="Flight, airport or aircraft"><select aria-label="Status" id="status11"><option>All</option>${listOptions(stages)}</select></div><div id="schedule11"></div></article>`;
  by9("route11").onchange = map11;
  map11();
  function draw() {
    const matches = flights.filter(
      (f) =>
        (by9("status11").value === "All" ||
          f.status === by9("status11").value) &&
        [f.id, f.from, f.to, f.plane, f.crew, f.gate]
          .join(" ")
          .toLowerCase()
          .includes(by9("find11").value.toLowerCase()),
    );
    by9("schedule11").innerHTML = table11(
      [
        "Flight",
        "Route",
        "Local time",
        "Aircraft",
        "Gate",
        "Tickets",
        "Status",
        "",
      ],
      matches.map((f) => [
        f.id,
        f.from + " → " + f.to,
        f.date + " · " + f.time,
        f.plane,
        f.gate,
        tickets.filter((t) => t.id === f.id).length,
        f.status,
        f.status === "Scheduled"
          ? `<button onclick="editFlight('${f.id}',3)">Edit</button>`
          : "—",
      ]),
    );
  }
  by9("find11").oninput = by9("status11").onchange = draw;
  draw();
  scrollTo(0, 0);
}
function table11(headers, rows) {
  return rows.length
    ? `<div class="scroll11"><table><thead><tr>${headers.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`
    : "<p>No matching records.</p>";
}
function map11() {
  const fs = state.ops.flights,
    f = fs[+by9("route11").value];
  if (!f) return;
  const a = airports[f.from],
    b = airports[f.to],
    proj = geo
      .geoOrthographic()
      .translate([340, 145])
      .scale(Math.min(1440, 210 / geo.geoDistance(a, b)))
      .rotate([-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2])
      .clipExtent([
        [0, 0],
        [680, 290],
      ]),
    path = geo.geoPath(proj);
  by9("map11").innerHTML =
    `<svg viewBox="0 0 680 290" role="img" aria-label="Flight network"><path fill="#d5dfdc" stroke="#c3ceca" d="${path(continents)}"/><path fill="none" stroke="#18384a11" d="${path(geo.geoGraticule10())}"/>${[...fs.filter((x) => x !== f), f].map((x) => `<path fill="none" stroke="${x === f ? "#ac6821" : "#60788e"}" stroke-width="${x === f ? 3 : 1}" d="${path({ type: "LineString", coordinates: [airports[x.from], airports[x.to]] }) || ""}"/>`).join("")}${[
      f.from,
      f.to,
    ]
      .map((k) => {
        const [x, y] = proj(airports[k]);
        return `<g transform="translate(${x} ${y})"><circle r="14" fill="#af762531"/><circle r="6" fill="#123244"/><text x="13" y="-9" font-weight="bold" font-size="20" fill="#132e41">${k}</text></g>`;
      })
      .join("")}</svg>`;
}
async function bookings11() {
  const all = await request("admin/reservations");
  frame9(
    "Bookings",
    '<article class="table11"><div class="row"><input id="find11" placeholder="PNR or account" type="search"><select id="kind11" aria-label="Booking status"><option>All</option><option>Active</option><option>Refunded</option></select><button id="csv11">Export CSV</button></div><div id="table11"></div></article>',
  );
  function draw() {
    const headers = ["PNR", "Account", "Date", "Tickets", "Amount", "Status"],
      rows = all
        .map((b) => [
          b.ref,
          b.account,
          new Date(b.created).toLocaleDateString(),
          b.segments,
          b.value,
          b.cancelled ? "Refunded" : "Active",
        ])
        .filter(
          (r) =>
            (r[0] + r[1])
              .toLowerCase()
              .includes(by9("find11").value.toLowerCase()) &&
            (by9("kind11").value === "All" || r[5] === by9("kind11").value),
        );
    by9("table11").innerHTML = table11(
      headers,
      rows.map((r) => r.map((v, i) => (i === 4 ? money(v) : esc9(v)))),
    );
    by9("csv11").onclick = () => csv9([headers, ...rows], "bookings");
  }
  by9("find11").oninput = by9("kind11").onchange = draw;
  draw();
}
function revenue11() {
  frame9(
    "Revenue explorer",
    '<article class="table11"><div class="row"><select aria-label="Group" id="group11"><option>Route</option><option>Aircraft</option><option>Departure date</option></select><button id="csv11">Export CSV</button></div><div id="table11"></div></article>',
  );
  function draw() {
    const groups = new Map();
    for (const t of state.sales) {
      const key = [
        t.from + " → " + t.to,
        state.ops.flights.find((f) => f.id === t.id)?.plane ||
          "Network services",
        t.date,
      ][by9("group11").selectedIndex];
      let v = groups.get(key) || [key, 0, 0];
      v[1]++;
      v[2] += t.price;
      groups.set(key, v);
    }
    const rows = [...groups.values()].sort((a, b) => b[2] - a[2]),
      sum = total(state.sales),
      head = [by9("group11").value, "Tickets", "Sales (INR)"];
    by9("table11").innerHTML =
      "<h2>" +
      money(sum) +
      " · Active sales</h2>" +
      table11(
        [...head, "Share"],
        rows.map(([k, n, v]) => [
          k,
          n,
          money(v),
          `<progress max="${sum}" value="${v}"></progress> ${Math.round((100 * v) / sum)}%`,
        ]),
      );
    by9("csv11").onclick = () => csv9([head, ...rows], "sales");
  }
  by9("group11").onchange = draw;
  draw();
}
function settings11() {
  frame9(
    "Workspace settings",
    `<label><input type="checkbox" id="compact11" ${document.body.classList.contains("compact11") ? "checked" : ""}> Compact table rows</label><p>Saved on this browser. Flight times are local to their departure airports. Reports use INR.</p><button onclick="lab(2)">Schedule history</button>`,
  );
  by9("compact11").onchange = (e) => {
    document.body.classList.toggle("compact11", e.target.checked);
    localStorage.compact11 = e.target.checked ? "yes" : "no";
  };
}
function maintenance11() {
  const s = opsData();
  frame9(
    "Aircraft lifecycle",
    `<article class="table11"><div class="row"><h2>Fleet availability</h2><button onclick="operations(5)">Open maintenance register →</button></div>
 ${table11(
   ["Aircraft", "Model", "Status", "Assignments", "Next inspection"],
   s.fleet.map((a) => [
     a.id,
     esc9(a.model),
     esc9(a.work || "Available"),
     s.flights.filter((f) => f.plane === a.id && f.status !== "Arrived").length,
     esc9(s.due?.[a.id] || "Unscheduled"),
   ]),
 )}
 <form class="row"><label>Aircraft<select name="id">${listOptions(s.fleet.map((a) => a.id))}</select></label><label>Inspection date<input name="date" type="date" required min="${new Date().toLocaleDateString("sv-SE")}"></label><button class="primary">Schedule inspection</button></form><p>Dates are planning reminders. Use the maintenance register to take an unassigned aircraft out of service.</p></article>
 <h2>Inspection history</h2>${table11(
   ["Aircraft", "Recorded", "Action"],
   (s.inspections || []).map((i) => [
     esc9(i.aircraft),
     new Date(i.date).toLocaleString(),
     esc9(i.status),
   ]),
 )}`,
  );
  main.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    (s.due ||= {})[v.id] = v.date;
    (s.inspections ||= []).unshift({
      aircraft: v.id,
      date: new Date().toISOString(),
      status: "Scheduled " + v.date,
    });
    await commit(s, v.id + " inspection scheduled " + v.date);
    maintenance11();
  };
}
