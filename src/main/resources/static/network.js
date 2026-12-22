const total = (items) => items.reduce((sum, t) => sum + t.price, 0);
function dynamicFare(f) {
  const sold = state.seats.filter(
    (t) => t.sold && t.date === f.date && t.id === f.id,
  ).length;
  const markup = Math.min(30, 2 * sold);
  return { ...f, markup, price: Math.round((f.price * (100 + markup)) / 100) };
}
function notices() {
  return JSON.parse(localStorage.getItem("anInbox:" + state.user) || "[]");
}
function updateBadge() {
  if(!document.querySelector("#alerts"))return;
  const count = notices().filter((n) => !n.read).length+(state.events||[]).filter(e=>!e.confirmed).length;
  document.querySelector("#alerts").textContent =
    "Alerts" + (count ? " (" + count + ")" : "");
}
function notify(text, urgent = false) {
  localStorage.setItem(
    "anInbox:" + state.user,
    JSON.stringify(
      [{ text, urgent, time: new Date().toLocaleString() }, ...notices()].slice(
        0,
        80,
      ),
    ),
  );
  updateBadge();
}
function inbox() {
  const entries = notices();
  main.innerHTML =
    '<div class="row"><h2>Notification centre</h2><button onclick="markRead()">Mark local alerts read</button></div><button onclick="trips()">Open my trips</button>';
  main.insertAdjacentHTML("beforeend",updates12(true));
  if (!entries.length&&!state.events?.length)
    main.insertAdjacentHTML("beforeend", "<section>No updates yet.</section>");
  entries
    .sort(
      (a, b) =>
        Number(a.read) - Number(b.read) || Number(b.urgent) - Number(a.urgent),
    )
    .forEach((n) => {
      const item = document.createElement("article");
      item.innerHTML = "<small></small><h3></h3>";
      item.querySelector("small").textContent =
        (n.read ? "Read" : n.urgent ? "Priority" : "New") + " · " + n.time;
      item.querySelector("h3").textContent = n.text;
      main.append(item);
    });
}
function markRead() {
  localStorage.setItem(
    "anInbox:" + state.user,
    JSON.stringify(notices().map((n) => ({ ...n, read: true }))),
  );
  updateBadge();
  inbox();
}
function balance() {
  const t = data.read();
  return total(t.filter((x) => x.cancelled)) - total(t.filter((x) => x.wallet));
}
function wallet() {
  const tickets = data.read(),
    points = Math.floor(total(tickets.filter((t) => !t.cancelled)) / 100);
  main.innerHTML = `<section class="control"><div><small>AeroWallet · demo credit</small><h1>${money(balance())}</h1>Available for full bookings</div><div><small>Horizon Club</small><h2>${points} points</h2>${club9().tier} membership</div></section>
 <button onclick="home()">Book a flight</button> <button onclick="trips()">My trips</button>
 <p>One point per ₹100 of active bookings. Silver starts at 0 points, Gold at 150 and Platinum at 500. Cancellation reverses points and credits the full simulated fare.</p><h2>Booking ledger</h2>`;
  for (const pnr of new Set(tickets.map((t) => t.pnr))) {
    const group = tickets.filter((t) => t.pnr === pnr),
      first = group[0];
    main.insertAdjacentHTML(
      "beforeend",
      `<article class="row"><b>${pnr}</b><span>${first.wallet ? "Wallet debit" : "Simulated card"} · ${money(total(group))}</span>${first.cancelled ? "<span>Refund +" + money(total(group)) + "</span>" : ""}</article>`,
    );
  }
  if (!tickets.length)
    main.insertAdjacentHTML("beforeend", "<p>No transactions yet.</p>");
}
async function delayFlight(id) {
  const s = opsData(),
    f = s.flights.find((x) => x.id === id);
  if (f.status !== "Scheduled") return;
  const d = new Date(f.date + "T" + f.time + "Z");
  d.setUTCMinutes(d.getUTCMinutes() + 30);
  if (d.toISOString().slice(0, 10) !== f.date)
    return alert("This demo only supports same-day delays.");
  const time = d.toISOString().slice(11, 16),
    error = conflict(s, { ...f, time });
  if (error) return alert(error + ". Reassign resources first.");
  f.time = time;
  f.delay = (f.delay || 0) + 30;
  const message = id + " · Delayed " + f.delay + " min · New departure " + time;
  await commit(s, message);
  notify(message, true);
  operations(3);
}
function alternatives(t) {
  const source = opsData().flights.find((x) => x.id === t.id);
  if (!source?.delay || source.status !== "Scheduled") return [];
  const rows = data.read(),
    group = rows.filter(
      (x) => x.pnr === t.pnr && x.id === t.id && !x.cancelled,
    );
  return data
    .flights(t)
    .filter(
      (f) =>
        f.id !== t.id &&
        f.time > source.time &&
        !f.delay &&
        group.every(
          (x) =>
            !state.seats.some(
              (r) =>
                !r.cancelled &&
                r.id === f.id &&
                r.date === f.date &&
                r.seat === x.seat,
            ),
        ),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}
function offerChange(card, t) {
  if (!t.plane) return;
  const f = opsData().flights.find((x) => x.id === t.id);
  if (!f?.delay || f.status !== "Scheduled") return;
  const choices = alternatives(t);
  const box = document.createElement("article");
  box.innerHTML = `<b>Delayed ${f.delay} min · Now ${f.time}</b><div>${choices.length ? "Later same-day options for the entire party. Keep your seats and fare. Check in again after switching." : "No later same-day flight with the same seats."}</div>`;
  for (const other of choices) {
    const b = document.createElement("button");
    b.textContent = "Switch to " + other.id + " · " + other.time;
    b.onclick = async () => {
      if (
        !confirm(
          "Switch this leg for all passengers? Existing boarding passes will be replaced.",
        )
      )
        return;
      const dest = alternatives(t).find((x) => x.id === other.id);
      if (!dest) return trips();
      await request("bookings/" + t.pnr + "/change", "POST", {
        id: t.id,
        target: dest.id,
      });
      await refresh();
      notify(t.pnr + " · Rebooked on " + dest.id + " · Check in again", true);
      trips();
    };
    box.append(b);
  }
  card.append(box);
}
