const main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const cities = {
  BLR: "Bengaluru",
  CCU: "Kolkata",
  DEL: "Delhi",
  BOM: "Mumbai",
  DXB: "Dubai",
  SIN: "Singapore",
  HYD: "Hyderabad",
  GOI: "Goa",
  MAA: "Chennai",
  BKK: "Bangkok",
};
const roles = [
  "Passenger",
  "Travel agent",
  "Airline admin",
  "Airport operations",
  "Crew",
  "Maintenance",
  "Super admin",
];
const data = {
  read: () => state.trips,
  flights: ({ from, to, date }) =>
    ["06:20", "11:45", "18:10"]
      .map((time, i) => ({
        from,
        to,
        date,
        time,
        id:
          "AN " +
          (100 +
            Object.keys(cities).indexOf(from) * 30 +
            Object.keys(cities).indexOf(to) * 3 +
            i),
        price:
          ([from, to].some((x) => ["SIN", "DXB"].includes(x)) ? 13400 : 4250) +
          i * 650 +
          new Date(date).getUTCDay() * 100,
      }))
      .concat(published(from, to, date))
      .map(dynamicFare),
};
const money = (n) => "₹" + n.toLocaleString("en-IN"),
  day = new Date();
day.setDate(day.getDate() + 1);
const tomorrow = new Date(+day - day.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
let query = { from: "BLR", to: "CCU", date: tomorrow },
  flight,
  seat;
function theme() {
  localStorage.setItem(
    "anTheme",
    document.body.classList.toggle("dark") ? "dark" : "",
  );
}
function options(v) {
  return Object.entries(cities)
    .map(
      ([k, c]) =>
        `<option value="${k}" ${k === v ? "selected" : ""}>${c} · ${k}</option>`,
    )
    .join("");
}
function home() {
  if (hold) releaseHold();
  publicNav();
  main.innerHTML = `<div class="cover11"></div>
<section class="search"><div class="tabs11"><button aria-pressed="true" onclick="home()">Book a flight</button><button onclick="openTrips11()">Manage booking</button><button onclick="openTrips11(true)">Check in</button><button onclick="board11()">Flight status</button></div><form>
<div class="row wide"><button type="button" id="mode" onclick="toggleMode()">One way ⇄</button>
<button type="button" onclick="fareGrid12()">Flexible dates</button><label>Travellers<select name="count">${[1, 2, 3, 4].map((n) => `<option ${n === count ? "selected" : ""}>${n}</option>`).join("")}</select></label>
<label>Cabin<select name="cabin"><option>Economy</option><option ${business ? "selected" : ""}>Business</option></select></label></div>
<label>From<select name="from">${options(query.from)}</select></label>
<button type="button" class="swap" aria-label="Swap airports" onclick="swap()">⇄</button><label>To<select name="to">${options(query.to)}</select></label>
<label>Departure<input name="date" type="date" min="${tomorrow}" required value="${query.date}"></label>
<label id="returnLabel">Return<input name="back" type="date" required value="${back}"></label>
<button class="primary">Search flights →</button></form></section>
${editorial11()}`;
  cover12(0);
  window.scrollTo(0, 0);
  const form = main.querySelector("form");
  form.elements.date.onchange = syncDates;
  syncDates();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    if (v.from === v.to) return alert("Choose different airports");
    query = { from: v.from, to: v.to, date: v.date };
    back = v.back || "";
    business = v.cabin === "Business";
    count = +v.count;
    await refresh();
    results();
  };
}
function skyline(i) {
  return `<div class="photo" style="background-position:${i * 50}% 100%"></div>`;
}
let round = false,
  business = false,
  count = 1,
  back = "",
  outbound,
  legs,
  chosen;
function toggleMode() {
  round = !round;
  syncDates();
}
function syncDates() {
  const f = main.querySelector("form").elements;
  f.back.disabled = !round;
  document.querySelector("#returnLabel").hidden = !round;
  document.querySelector("#mode").textContent = round
    ? "Round trip ⇄"
    : "One way ⇄";
  if (f.date.value) {
    const d = new Date(f.date.value);
    d.setUTCDate(d.getUTCDate() + 1);
    f.back.min = d.toISOString().slice(0, 10);
    if (f.back.value < f.back.min) f.back.value = f.back.min;
  }
}
function route(inbound) {
  return inbound ? { from: query.to, to: query.from, date: back } : query;
}
function fares(inbound) {
  return data.flights(route(inbound)).map((f) => ({
    ...f,
    price: f.price * (business ? 2 : 1),
    cabin: business ? "Business" : "Economy",
  }));
}
function selectFlight(inbound, i) {
  const f = fares(inbound)[i];
  if (!inbound) {
    outbound = f;
    if (round) return results(true);
  }
  legs = inbound ? [outbound, f] : [outbound];
  chosen = legs.map(() => []);
  if(state.guest){pending11='seats';return signIn()}
  choose(0);
}
function taken(f, s) {
  return state.seats.some(
    (t) =>
      t.id === f.id && t.date === f.date && t.seat === s && (t.sold || !t.mine),
  );
}
function choose(i) {
  const f = legs[i];
  let html = "";
  for (let r = business ? 11 : 1; r <= (business ? 14 : 10); r++)
    for (const c of "ABC DEF") {
      const s = r + c;
      html +=
        c === " "
          ? "<span></span>"
          : `<button aria-pressed="${chosen[i].includes(s)}" ${taken(f, s) || ["2B", "4F", "6A", "7C"].includes(s) ? "disabled" : ""} onclick="pick(${i},'${s}')">${s}</button>`;
    }
  renderCabin(i, f, html);
}
function pick(i, s) {
  let a = chosen[i];
  if (a.includes(s)) a.splice(a.indexOf(s), 1);
  else if (a.length < count) a.push(s);
  else a[count - 1] = s;
  choose(i);
}
function checkout() {
  window.scrollTo(0, 0);
  const fare = legs.reduce((n, f) => n + f.price, 0);
  main.innerHTML =
    step(2) +
    `<button onclick="releaseHold().then(()=>choose(${legs.length - 1}))">← Seats</button><section><small id="until"></small><h2 class="display">Review <i>your trip.</i></h2>${legs.map((f, i) => `<p>${f.from} → ${f.to} · ${f.date} · ${f.time} · ${f.cabin} · ${chosen[i].join(", ")}</p>`).join("")}<p>Use fictional names only. Base total ${money(fare * count)}</p><form>${chosen[0].map((s, j) => `<label>Passenger ${j + 1} · ${chosen.map((a) => a[j]).join(" / ")}<input required pattern=".*\\S.*" maxlength="55"></label>`).join("")}<label>Extras per person per flight<select><option value="0">None</option><option value="350">Meal +₹350</option><option value="900">Bag +₹900</option><option value="1250">Both +₹1,250</option></select></label><button class="primary"></button></form></section>`;
  const form = main.querySelector("form"),
    extras = form.querySelector("select");
  const method = document.createElement("label");
  method.innerHTML =
    '<input type="checkbox" id="useCredit"> Use demo wallet (' +
    money(balance()) +
    " available, full payment only)";
  form.insertBefore(method, form.querySelector("button"));
  method.insertAdjacentHTML("beforebegin", `<label>Simulated payment<select id="pay10"><option>Card</option><option>UPI</option><option>Net banking</option></select></label>`);
  method.querySelector("input").onchange=e=>by9("pay10").disabled=e.target.checked;
  extras.onchange = () =>
    (form.querySelector("button").textContent =
      "Simulate payment · " +
      money(count * (fare + legs.length * Number(extras.value))));
  extras.onchange();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (legs.some((f, i) => chosen[i].some((s) => taken(f, s)))) {
      alert("Seat unavailable. Please reselect.");
      return results();
    }
    if (
      legs.some(
        (f) =>
          f.plane &&
          !published(f.from, f.to, f.date).some((a) => a.id === f.id),
      )
    ) {
      alert("Flight no longer on sale.");
      return results();
    }
    const records = legs.flatMap((f, i) =>
      chosen[i].map((seat, j) => ({
        ...f,
        seat,
        passenger: form.querySelectorAll("input")[j].value,
        price: f.price + Number(extras.value),
        extra: extras.selectedOptions[0].text,
      })),
    );
    const use = form.querySelector("#useCredit").checked;
    if (use && total(records) > balance())
      return alert(
        "Insufficient demo credit. Uncheck wallet to use another simulated method.",
      );
    const btn = form.querySelector("button");
    btn.disabled = true;
    let receipt;
    try {
      receipt = await request("bookings", "POST", {
        token: hold.token,
        names: records.map((t) => t.passenger),
        extra: Number(extras.value),
        wallet: use,
      });
    } finally {
      btn.disabled = false;
    }
    hold = null;
    await refresh();
    notify("Confirmed via " + (use ? "wallet" : by9("pay10").value) + " · " + receipt.pnr + " · " + money(total(records)));
    trips(true);
  };
}
async function cancelTrip(pnr) {
  const active = data.read().filter((t) => t.pnr === pnr && !t.cancelled);
  if (!active.length) return;
  if (
    !confirm(
      "Cancel this entire booking? " +
        money(total(active)) +
        " will return to the demo wallet.",
    )
  )
    return;
  await request("bookings/" + pnr + "/cancel", "POST");
  await refresh();
  notify("Cancelled · " + pnr + " · Wallet credit " + money(total(active)));
  trips();
}
function trips(done = false) {
  window.scrollTo(0, 0);
  main.innerHTML =
    (done ? step(3) : "") +
    `<h2 class="display">${done ? "Booking <i>confirmed.</i>" : "My <i>trips.</i>"}</h2><button onclick="home()">Book another flight</button>`;
  main.insertAdjacentHTML("beforeend",updates12());
  const records = data.read();
  main.insertAdjacentHTML("beforeend", connections(records));
  if (!records.length) main.innerHTML += "<p>No trips yet.</p>";
  for (const pnr of new Set(records.map((t) => t.pnr))) {
    const list = records.filter((t) => t.pnr === pnr);
    const card = document.createElement("section");
    card.className = "ticket";
    card.innerHTML = `<small>Demo · Not valid for travel</small><h2>PNR ${pnr} · ${list[0].cancelled ? "Cancelled" : money(list.reduce((n, t) => n + t.price, 0))}</h2>`;
    for (const t of list) {
      const line = document.createElement("p");
      line.textContent = [
        t.passenger,
        t.from + " → " + t.to,
        t.date,
        t.time,
        t.id,
        t.cabin || "Economy",
        "Seat " + t.seat,
        "Extras: " + (t.extra || "None"),
        money(t.price),
      ].join(" · ");
      card.append(line);
      if (!t.cancelled && list.find((x) => x.id === t.id) === t)
        offerChange(card, t);
      if (!t.cancelled) card.append(journey(t));
    }
    if (!list[0].cancelled)
      card.insertAdjacentHTML(
        "beforeend",
        `<button onclick="window.print()">Print trips</button> <button onclick="cancelTrip('${pnr}')">Cancel booking</button>`,
      );
    documents9(card,list);
    main.append(card);
  }
}
bootApp();
