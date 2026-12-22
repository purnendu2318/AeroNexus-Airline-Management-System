const by9 = (id) => document.getElementById(id),
  active9 = () => state.trips.filter((t) => !t.cancelled);
const esc9 = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function club9() {
  const points = Math.floor(total(active9()) / 100),
    tier = points >= 500 ? "Platinum" : points >= 150 ? "Gold" : "Silver";
  return {
    points,
    tier,
    next:
      points >= 500
        ? "Top tier"
        : points >= 150
          ? 500 - points + " to Platinum"
          : 150 - points + " to Gold",
  };
}
function frame9(title,body){
 main.innerHTML='<h2 class="display">'+title+'</h2>'+body;scrollTo(0,0)
}
function download9(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function documents9(card, list) {
  for (const type of ["Ticket", "Invoice"]) {
    if (type === "Ticket" && list[0].cancelled) continue;
    const b = document.createElement("button");
    b.textContent = type + " PDF";
    b.onclick = () => pdf9(list, type);
    card.append(b);
  }
}
// One JPEG page per segment preserves scripts and the rupee glyph without remote fonts.
function pdf9(list, type) {
  const pages = list.length,
    parts = [],
    offset = [0],
    enc = new TextEncoder();
  let length = 0;
  function put(v) {
    const bytes = typeof v === "string" ? enc.encode(v) : v;
    parts.push(bytes);
    length += bytes.length;
  }
  function obj(n, body) {
    offset[n] = length;
    put(n + " 0 obj\n" + body + "\n");
  }
  put("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  obj(
    2,
    "<< /Type /Pages /Count " +
      pages +
      " /Kids [" +
      list.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "] >>\nendobj",
  );
  list.forEach((t, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1680;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#faf7ef";
    ctx.fillRect(0, 0, 1200, 1680);
    ctx.fillStyle = "#091f34";
    ctx.fillRect(0, 0, 1200, 400);
    function write(s, y, size = 38, col = "#091f34") {
      ctx.fillStyle = col;
      ctx.font = size + "px sans-serif";
      ctx.fillText(s, 90, y, 1020);
    }
    write(
      "AeroNexus    /    " + type.toUpperCase() + "    ·    " + t.pnr,
      130,
      42,
      "white",
    );
    write(t.from + "    →    " + t.to, 300, 100, "#ff7447");
    [
      t.passenger,
      t.id + "    /    " + t.date + "    /    " + t.time + " local",
      t.cabin + "    ·    Seat " + t.seat + "    ·    Gate " + currentGate(t),
      "Extras    /    " + (t.extra || "None"),
      "Segment amount    " + money(t.price),
      "Booking total    " + money(total(list)),
      t.cancelled
        ? "Refunded to travel wallet"
        : t.wallet
          ? "Payment    /    Travel wallet"
          : "Confirmed    /    Demo payment",
    ].forEach((x, k) => write(x, 550 + 112 * k));
    write("SIMULATION ONLY    /    NOT VALID FOR TRAVEL OR TAX", 1490, 30);
    write("Page " + (i + 1) + " of " + pages, 1570, 26);
    const bytes = Uint8Array.from(
        atob(canvas.toDataURL("image/jpeg", 0.93).split(",")[1]),
        (c) => c.charCodeAt(0),
      ),
      n = i * 3 + 3,
      cmd = "q 600 0 0 840 0 0 cm /Img Do Q\n";
    obj(
      n,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 840] /Resources << /XObject << /Img ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>\nendobj`,
    );
    obj(
      n + 1,
      "<< /Length " + cmd.length + " >>\nstream\n" + cmd + "endstream\nendobj",
    );
    obj(
      n + 2,
      "<< /Type /XObject /Subtype /Image /Width 1200 /Height 1680 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        bytes.length +
        " >>\nstream",
    );
    put(bytes);
    put("\nendstream\nendobj\n");
  });
  const xref = length;
  put("xref\n0 " + offset.length + "\n0000000000 65535 f \n");
  offset
    .slice(1)
    .forEach((x) => put(String(x).padStart(10, "0") + " 00000 n \n"));
  put(
    "trailer\n<< /Size " +
      offset.length +
      " /Root 1 0 R >>\nstartxref\n" +
      xref +
      "\n%%EOF",
  );
  download9(
    new Blob(parts, { type: "application/pdf" }),
    type + "-" + list[0].pnr + ".pdf",
  );
}
function csv9(rows, name) {
  const body = rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  download9(new Blob(["\ufeff" + body], { type: "text/csv" }), name + ".csv");
}
function ceo9() {
  if (!state.admin) return;
  frame9(
    "Cost forecast",
    `<p>Managed flights only · Model the result before expanding. These estimates do not move real funds.</p><div class="row"><label>Fixed cost per departure ₹<input id="fixed9" type="number" min="0" value="30000"></label><label>Cost per minute ₹<input id="rate9" type="number" min="0" value="320"></label><label>Additional seats per flight<input id="seats9" type="range" min="0" max="60" value="15"></label></div><div id="finance9"></div><button id="csv9">Export financial CSV</button> <button onclick="editFlight()">Launch route</button>`,
  );
  function update() {
    const fixed = Math.max(0, +by9("fixed9").value),
      rate = Math.max(0, +by9("rate9").value),
      extra = +by9("seats9").value;
    const rows = state.ops.flights.map((f) => {
      const sold = state.sales.filter((t) => t.id === f.id),
        sales = total(sold),
        cost = Math.round(fixed + rate * f.minutes),
        forecast =
          sales +
          Math.min(extra, Math.max(0, 84 - sold.length)) * f.price -
          cost;
      return [f.id, f.from + " → " + f.to, sold.length, sales, cost, forecast];
    });
    const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    by9("finance9").innerHTML =
      `<section class="sky9 admin9"><small>PROJECTED NET　 /　 UP TO ${extra} EXTRA SEATS AT BASE FARE</small><h2>${money(sum(5))}</h2>Current sales ${money(sum(3))} · Costs ${money(sum(4))} · Current net ${money(sum(3) - sum(4))}</section>` +
      rows
        .map(
          (r) =>
            `<div class="line8"><b>${r[0]} · ${r[1]}</b><p>${r[2]} sold · Projected net ${money(r[5])}</p><progress max="84" value="${Math.min(84, r[2] + extra)}"></progress></div>`,
        )
        .join("");
    by9("csv9").onclick = () =>
      csv9(
        [
          [
            "Flight",
            "Route",
            "Sold",
            "Revenue INR",
            "Cost INR",
            "Forecast net INR",
          ],
          ...rows,
        ],
        "airline-finances",
      );
  }
  main.querySelectorAll("input").forEach((el) => (el.oninput = update));
  update();
}
function people9() {
  if (!state.admin) return;
  const s = opsData(),
    staff = (s.staff ||= []);
  frame9(
    "People <i>& fleet.</i>",
    `<h2>Crew roster</h2><form class="row"><label>Fictional staff name<input required maxlength="32" pattern="[a-zA-Z ]{2,32}" name="alias"></label><label>Role<select name="role">${listOptions(["Pilot", "First officer", "Cabin crew", "Engineer"])}</select></label><label>Team<select name="team">${listOptions(teams)}</select></label><button>Add employee</button></form><div id="staff9"></div><h2>Aircraft</h2><button onclick="operations(5)">Acquire or maintain aircraft →</button><div id="fleet9"></div><h3>Retired</h3>${(s.retired || []).map((a) => esc9(a.id)).join(", ") || "None"}`,
  );
  main.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (!v.alias.trim()) return;
    staff.push(v);
    await commit(s, "Roster added " + v.role + " to " + v.team);
    people9();
  };
  function row(id, label, button, fn) {
    const el = document.createElement("div");
    el.className = "line8 row";
    el.textContent = label;
    const b = document.createElement("button");
    b.textContent = button;
    b.onclick = fn;
    el.append(b);
    by9(id).append(el);
  }
  staff.forEach((p, i) =>
    row(
      "staff9",
      p.alias +
        " · " +
        p.role +
        " · " +
        p.team +
        " · " +
        s.flights.filter((f) => f.crew === p.team).length +
        " assignments",
      "Remove",
      async () => {
        staff.splice(i, 1);
        await commit(s, "Roster removed " + p.role);
        people9();
      },
    ),
  );
  s.fleet.forEach((a, i) =>
    row(
      "fleet9",
      a.id + " · " + a.model + " · " + (a.work || "Available"),
      "Retire",
      async () => {
        if (s.flights.some((f) => f.plane === a.id) || s.fleet.length <= 1)
          return alert(
            "Keep at least one aircraft and reassign flights before retiring.",
          );
        if (!confirm("Retire " + a.id + "?")) return;
        (s.retired ||= []).push(...s.fleet.splice(i, 1));
        await commit(s, a.id + " retired");
        people9();
      },
    ),
  );
}
function dispatch9() {
  if (!state.admin) return;
  const s = opsData();
  frame9(
    "Route <i>dispatch.</i>",
    `<button class="primary" onclick="editFlight()">New flight</button> <button onclick="lab(0)">Terminal</button><h2>Station desks</h2><form class="row"><select name="code" aria-label="Airport">${options("BLR")}</select><label>Service desk<input name="desk" pattern="[A-Za-z0-9 ]{1,20}" required></label><button>Save station</button></form><p>${Object.entries(
      s.desks || {},
    )
      .map(([k, v]) => esc9(k + " · " + v))
      .join(
        " / ",
      )}</p><h2>Managed schedule</h2><p>Only unoccupied scheduled services can be withdrawn. Reassign equipment and gates through Edit.</p><div id="services9"></div><h3>Cancelled services</h3>${(s.withdrawn || []).map((x) => esc9(x.id)).join(", ") || "None"}`,
  );
  main.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    (s.desks ||= {})[v.code] = v.desk;
    await commit(s, "Desk changed at " + v.code);
    dispatch9();
  };
  s.flights.forEach((f, i) => {
    const row = document.createElement("div");
    row.className = "line8 row";
    row.textContent =
      f.id +
      " · " +
      f.from +
      " → " +
      f.to +
      " · " +
      f.date +
      " " +
      f.time +
      " · " +
      money(f.price);
    if (f.status === "Scheduled") {
      const edit = document.createElement("button"),
        cancel = document.createElement("button");
      edit.textContent = "Edit";
      edit.onclick = () => editFlight(f.id);
      cancel.textContent = "Cancel flight";
      cancel.onclick = async () => {
        if (state.seats.some((t) => t.id === f.id))
          return alert("Active tickets or seat holds prevent cancellation.");
        if (s.flights.length === 1)
          return alert("Keep one service for the simulation.");
        if (!confirm("Withdraw " + f.id + " from sale?")) return;
        (s.withdrawn ||= []).push(...s.flights.splice(i, 1));
        await commit(s, "Cancelled " + f.id);
        dispatch9();
      };
      row.append(edit, cancel);
    }
    by9("services9").append(row);
  });
}
function manifest9() {
  if (!state.admin) return;
  const s = opsData();
  frame9(
    "Passenger <i>desk.</i>",
    '<p>Active tickets · Names and booking references stay private. Use seat-level service flags for simulated assistance.</p><input id="filter9" type="search" placeholder="Flight, city code or seat"><button id="export9">Export manifest CSV</button><div id="rows9"></div>',
  );
  function show() {
    const rows = [];
    by9("rows9").replaceChildren();
    state.sales.forEach((t) => {
      const key = [t.date, t.id, t.seat].join("/"),
        label = [
          t.id,
          t.date,
          t.from,
          t.to,
          t.seat,
          t.cabin,
          t.checked ? "Checked in" : "Booked",
        ];
      if (
        !label
          .join(" ")
          .toLowerCase()
          .includes(by9("filter9").value.toLowerCase())
      )
        return;
      const row = document.createElement("div");
      row.className = "line8 row";
      row.textContent = label.join(" · ");
      const select = document.createElement("select");
      select.ariaLabel = "Assistance";
      select.innerHTML = listOptions(
        ["Standard", "Meet at gate", "Mobility assistance", "Resolved"],
        s.flags?.[key],
      );
      rows.push([...label, select.value]);
      select.onchange = async () => {
        (s.flags ||= {})[key] = select.value;
        await commit(s, "Service request updated " + t.id);
        manifest9();
      };
      row.append(select);
      by9("rows9").append(row);
    });
    if (!rows.length) by9("rows9").textContent = "No matching active tickets.";
    by9("export9").onclick = () =>
      csv9(
        [
          [
            "Service",
            "Date",
            "From",
            "To",
            "Seat",
            "Cabin",
            "Status",
            "Service request",
          ],
          ...rows,
        ],
        "manifest",
      );
  }
  by9("filter9").oninput = show;
  show();
}
function log9() {
  if (state.admin)
    frame9(
      "Activity <i>log.</i>",
      state.ops.log
        .map((l) => '<p class="line8">' + esc9(l) + "</p>")
        .join("") || "No recent operations.",
    );
}
