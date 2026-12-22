const staffPage = document.body.classList.contains("station11");
let profile11 = {},
  pending11 = null;
async function guest11() {
  const publicData = await request("departures");
  state = {
    guest: true,
    user: "guest",
    trips: [],
    ops: { flights: publicData.flights },
    seats: publicData.demand.flatMap((d) =>
      Array.from({ length: Math.min(15, d.count) }, () => ({
        ...d,
        sold: true,
      })),
    ),
  };
}
function publicNav() {
  nav.innerHTML = `<button onclick="home()">Flights</button><button onclick="discover11()">Destinations</button><button onclick="openTrips11()">My trips</button><button onclick="help11()">Help</button>${state.guest ? '<a href="/admin.html">Staff login</a><button class="primary" onclick="signIn()">Sign in</button>' : '<button id="alerts" onclick="refresh().then(inbox)">Alerts</button><button class="primary" onclick="dashboard11()">My account</button><button onclick="logout()">Sign out</button>'}`;
  if (!state.guest) updateBadge();
  document.querySelector("footer").innerHTML =
    `<div><b>AeroNexus</b><p>Meridian Edition　 /　 12</p></div><div><button onclick="board11()">Flight status</button><button onclick="help11()">Help centre</button><a href="/admin.html">Staff login ↗</a></div><small>Travel simulation · Use fictional details only</small>`;
}
function editorial11() {
  const from = query.from;
  const picks = ["GOI", "DXB", "CCU", "SIN", "BKK", "BOM"]
    .filter((k) => k !== from)
    .slice(0, 3);
  return `<div class="headline11"><div><small>02　 /　 THE DESTINATION EDIT</small><h2>Where <i>next?</i></h2></div><div><button onclick="explore12()">Explore by budget ↗︎</button> <button onclick="discover11()">All destinations →</button></div></div>
 <div class="post11">${picks.map((to, i) => `<button onclick="fly8('${from}','${to}')">${picture8(fieldNotes[to][0], cities[to])}<span><small>${from} → ${to}　 /　 TOMORROW</small><b>${cities[to]}</b>From ${money(Math.min(...data.flights({ from, to, date: tomorrow }).map((f) => f.price)))}　↗</span></button>`).join("")}</div>
 <section class="story11"><div class="window11"></div><div><small>03　 /　 BEFORE YOU FLY</small><h2>At the <i>airport.</i></h2><p>Check your gate, review your baggage options and find your boarding pass before you leave.</p><button onclick="openTrips11(true)">Check in →</button> <button onclick="help11()">Baggage guide</button></div></section>
 <h2 class="display">Travel essentials</h2>${faq11()}`;
}
function faq11() {
  return [
    [
      "How do I get my boarding pass?",
      "Open My trips, select Check in and your QR pass will appear under the relevant flight.",
    ],
    [
      "Can I add a bag?",
      "Choose a baggage option during checkout. After check-in, use the bag controls in My trips to simulate each scan.",
    ],
    [
      "How do refunds work?",
      "Cancelling a booking releases all its seats and credits the full simulated amount to your travel wallet.",
    ],
    [
      "What happens if a flight is delayed?",
      "Open My trips to see updated departures. When eligible, you can switch to an alternative service on the same route.",
    ],
  ]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join("");
}
function discover11() {
  frame9(
    "Destination <i>guide.</i>",
    `<div class="row"><button onclick="explore12()">Explore by budget ↗︎</button><label>Flying from<select id="origin8" onchange="gallery8()">${options(query.from)}</select></label><label>Budget<select id="limit8" onchange="gallery8()"><option value="999999">All fares</option><option value="5000">₹5,000</option><option value="10000">₹10,000</option><option value="15000">₹15,000</option></select></label><button id="saved8" aria-pressed="false" onclick="this.setAttribute('aria-pressed',this.getAttribute('aria-pressed')!=='true');gallery8()">♥ Saved only</button></div><p>Tomorrow · Economy · One adult</p><div class="gallery8" id="cards8"></div>`,
  );
  gallery8();
}
async function openTrips11(check = false) {
  if (state.guest) {
    pending11 = check ? "check" : "trips";
    return signIn();
  }
  await refresh();
  trips();
  if (check) {
    const b = main.querySelector(".journey button.primary");
    if (b) {
      b.scrollIntoView({ block: "center" });
      b.focus();
    } else
      main.insertAdjacentHTML(
        "afterbegin",
        "<p>No pending check-ins. Existing passes appear below.</p>",
      );
  }
}
async function board11() {
  await refresh();
  frame9(
    "Flight <i>status.</i>",
    `<p>Managed departures · Local airport time</p><label>Flight or airport<input type="search" placeholder="AN 901 or BLR" id="find11"></label><div id="board11"></div>`,
  );
  function show() {
    by9("board11").innerHTML =
      state.ops.flights
        .filter((f) =>
          [f.id, f.from, f.to, cities[f.from], cities[f.to]]
            .join(" ")
            .toLowerCase()
            .includes(by9("find11").value.toLowerCase()),
        )
        .map(
          (f) =>
            `<article class="line8 row"><b>${f.id}　 ${f.from} → ${f.to}</b><span>${f.date} · ${f.time}</span><span>Gate ${f.gate}</span><b>${f.status}</b></article>`,
        )
        .join("") || "<p>No matching departures.</p>";
  }
  by9("find11").oninput = show;
  show();
}
async function dashboard11() {
  await refresh();
  const live = active9(),
    today = new Date().toLocaleDateString("sv-SE"),
    done = (t) =>
      t.date < today ||
      state.ops.flights.find((f) => f.id === t.id)?.status === "Arrived";
  const upcoming = live
      .filter((t) => !done(t))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    t = upcoming[0],
    svc = t && state.ops.flights.find((f) => f.id === t.id);
  main.innerHTML = `<div class="headline11"><div><small>MY ACCOUNT　 /　 ${club9().tier} MEMBER</small><h2>Welcome, <i>${esc9(profile11.nickname)}.</i></h2></div><button onclick="profileEdit11()">Edit profile</button></div>
 ${updates12()}<section class="next11"><div><small>${t ? "NEXT DEPARTURE　 /　 " + t.id : "YOUR NEXT JOURNEY"}</small><h2>${t ? t.from + " → " + t.to : "Where to?"}</h2>
 ${t ? `<p>${cities[t.from]} to ${cities[t.to]} · ${t.date} at ${t.time}</p><p>Gate ${currentGate(t)}　 ·　 Seat ${t.seat}　 ·　 ${esc9(state.ops.desks?.[t.from] || "Main desk")}</p><div class="journey11">${["Booked", "Checked in", "Boarding", "Departed", "Arrived"].map((k, i) => `<span class="${i === 0 || (i === 1 && t.checked) || (i >= 2 && stages.indexOf(svc?.status) >= i - 1) ? "hit" : ""}">${k}</span>`).join("")}</div><button onclick="openTrips11(true)">${t.checked ? "Boarding pass" : "Check in"} →</button>` : '<button onclick="home()">Find flights →</button>'}</div><div class="window11"></div></section>
 ${tiles8([
   ["My trips", upcoming.length + " upcoming tickets", "openTrips11()"],
   ["Wallet", money(balance()) + " available", "wallet()"],
   ["Journey history", live.filter(done).length + " past tickets", "past11()"],
   ["Support", "Requests and replies", "help11()"],
 ])}
 <h2>Before departure</h2>${tiles8([
   ["Travel checklist", "Prepare your bags", "packing8()"],
   ["Flight status", "Managed departures", "board11()"],
   ["Airport guide", "Terminal and gate map", "lab(0)"],
   [
     "Saved places",
     "Destinations in this browser",
     "discover11();by9('saved8').click()",
   ],
 ])}`;
  scrollTo(0, 0);
}
function past11() {
  frame9(
    "Journey history",
    state.trips
      .filter(
        (t) =>
          t.cancelled ||
          t.date < new Date().toLocaleDateString("sv-SE") ||
          state.ops.flights.find((f) => f.id === t.id)?.status === "Arrived",
      )
      .map(
        (t) =>
          `<div class="line8 row"><b>${t.from} → ${t.to}</b>${t.date} · ${t.cancelled ? "Refunded" : "Past"} · ${money(t.price)}</div>`,
      )
      .join("") || "<p>No past or cancelled journeys yet.</p>",
  );
}
function profileEdit11() {
  frame9(
    "Travel profile",
    `<form class="form11"><label>Display name<input name="nickname" required maxlength="48"></label><label>Preferred departure<select name="airport">${options(profile11.airport)}</select></label><button class="primary">Save changes</button></form>`,
  );
  const form = main.querySelector("form");
  form.elements.nickname.value = profile11.nickname;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const value = Object.fromEntries(new FormData(form));
    await request("profile", "PUT", value);
    profile11 = value;
    query.from = value.airport;
    if (query.from === query.to)
      query.to = query.from === "BLR" ? "CCU" : "BLR";
    dashboard11();
  };
}
async function help11() {
  if (state.guest) {
    frame9(
      "Help centre",
      faq11() +
        "<button onclick=\"pending11='support';signIn()\">Sign in to contact support</button>",
    );
    return;
  }
  const cases = await request("help");
  frame9(
    staffPage ? "Support inbox" : "Help centre",
    `${staffPage ? "" : faq11() + '<form class="form11"><h2>Contact the airline</h2><label>Topic<select name="subject">' + listOptions(["Booking", "Flight change", "Baggage", "Refund", "Other"]) + '</select></label><label>Message<textarea name="question" required maxlength="600" placeholder="Use fictional details only"></textarea></label><button class="primary">Send request</button></form>'}
 <h2>${staffPage ? "Customer requests" : "My requests"} · ${cases.length}</h2>${cases.map((c) => `<article class="line8"><small>${esc9(c.owner)} · ${new Date(c.created).toLocaleDateString()} · ${c.response ? "Answered" : "Open"}</small><h3>${esc9(c.subject)}</h3><p>${esc9(c.question)}</p>${c.response ? "<b>Staff reply</b><p>" + esc9(c.response) + "</p>" : staffPage ? '<form data-ticket="' + c.id + '"><textarea required maxlength="600" aria-label="Reply" name="response"></textarea><button class="primary">Reply</button></form>' : ""}</article>`).join("")}`,
  );
  main.querySelectorAll("form").forEach(
    (f) =>
      (f.onsubmit = async (e) => {
        e.preventDefault();
        await request(
          staffPage ? "admin/help/" + f.dataset.ticket : "help",
          staffPage ? "PUT" : "POST",
          Object.fromEntries(new FormData(f)),
        );
        await help11();
        if (!staffPage) main.querySelector("article")?.scrollIntoView();
      }),
  );
}
