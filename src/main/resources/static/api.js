let state = null,
  csrf = "",
  hold = null;
const nav = document.querySelector("nav");
async function token() {
  csrf = (await (await fetch("/api/csrf")).json()).token;
}
async function request(path, method = "GET", body) {
  if (state?.demo) throw Error("Exit the tour first.");
  const login = path === "login";
  const response = await fetch("/api/" + path, {
    method,
    headers: {
      "X-CSRF-TOKEN": csrf,
      "Content-Type": login
        ? "application/x-www-form-urlencoded"
        : "application/json",
    },
    body: login ? new URLSearchParams(body) : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 401 && !login) {
      state = null;
      signIn();
      throw Error("Sign in to continue.");
    }
    const problem = await response.json().catch(() => ({}));
    throw Error(
      problem.message ||
        {
          400: "Check your details and flight availability.",
          401: "Incorrect username or password.",
          403: "Access denied. Refresh and sign in again.",
          409: "That seat or fare is no longer available. Refresh to try again.",
        }[response.status] ||
        "The server could not complete the request.",
    );
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
async function refresh() {
  if (state?.guest) return guest11();
  state = await request("state");
  if(!state.admin){state.events=await request("updates");updateBadge()}
  for (const t of state.trips)
    if (t.plane) {
      const service = state.ops.flights.find((f) => f.id === t.id);
      if (service) t.time = service.time;
    }
}
function signIn(register = false) {
  scrollTo(0, 0);
  nav.innerHTML = staffPage
    ? '<a href="/">Passenger website ↗</a>'
    : '<button onclick="pending11=null;home()">← Back to flights</button>';
  main.innerHTML = `<div class="login11"><div><small>${staffPage ? "STAFF ACCESS　 /　 11" : "AERONEXUS MEMBERS"}</small><h2 class="display">${staffPage ? "Operations" : register ? "Create account" : "Welcome back"}</h2><p>${staffPage ? "Use your admin account. For first-time setup, run Start-Admin.cmd." : pending11 === "seats" ? "Your flights are selected. Sign in to choose seats." : "Manage your journeys in one place."}</p><form>
  <label>Username<input name="username" ${staffPage ? 'value="admin" readonly' : ""} pattern="[A-Za-z0-9_]{3,32}" autocomplete="username" required placeholder="3–32 letters, digits or _"></label>
  <label>Password<input type="password" name="password" autocomplete="${register ? "new" : "current"}-password" required minlength="10" maxlength="72" placeholder="At least 10 characters"></label>
  <output role="alert"></output><button class="primary">${register ? "Create account" : "Sign in"} →</button></form>
  ${staffPage ? "" : '<button class="plain" onclick="signIn(' + !register + ')">' + (register ? "Back to sign in" : "Create a passenger account") + "</button>"}
  </div></div>`;
  const form = main.querySelector("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    form.querySelector("button").disabled = true;
    try {
      await token();
      if (register) await request("register", "POST", fields);
      await request("login", "POST", fields);
      state = null;
      await token();
      await refresh();
      await enter();
    } catch (err) {
      form.querySelector("output").textContent = err.message;
    } finally {
      form.querySelector("button").disabled = false;
    }
  };
}
async function enter() {
  if (state.admin && !staffPage) return location.replace("/admin.html");
  if (staffPage && !state.admin) {
    nav.innerHTML = '<button onclick="logout()">Sign out</button>';
    main.innerHTML =
      '<h2>Passenger account active</h2><p>Sign out to use staff access.</p><a href="/">Return to your bookings</a>';
    return;
  }
  if (staffPage) {
    staffNav11();
    return adminHome();
  }
  profile11 = await request("profile");
  publicNav();
  const task = pending11;
  pending11 = null;
  if (task === "seats") {
    const latest = legs.map((f, i) =>
      fares(i === 1).find((n) => n.id === f.id),
    );
    if (
      latest.some(
        (f, i) => !f || f.price !== legs[i].price || f.time !== legs[i].time,
      )
    ) {
      results();
      alert(
        "Your departure or fare changed. Please check the updated flights.",
      );
      return;
    }
    legs = latest;
    return choose(0);
  }
  if (task === "trips" || task === "check")
    return openTrips11(task === "check");
  if (task === "support") return help11();
  query.from = profile11.airport;
  if (query.to === query.from) query.to = query.from === "CCU" ? "BLR" : "CCU";
  dashboard11();
}
async function logout() {
  await releaseHold();
  await request("logout", "POST");
  location.reload();
}
async function releaseHold() {
  if (hold) {
    const previous = hold;
    hold = null;
    await request("holds/" + previous.token, "DELETE");
    await refresh();
  }
}
async function beginCheckout() {
  const items = legs.flatMap((f, i) =>
    chosen[i].map((seat) => ({ ...f, seat })),
  );
  try {
    hold = await request("holds", "POST", { items });
    checkout();
    countDown();
  } catch (err) {
    await refresh();
    results();
    alert(err.message);
  }
}
async function bootApp() {
  if (location.protocol === "file:" || location.port === "5500") {
    main.innerHTML =
      '<h2>Open AeroNexus through Java</h2><p>Double-click Start.cmd in your project folder. Keep that window open.</p><a href="http://localhost:8080">Open AeroNexus on port 8080 →</a>';
    return;
  }
  try {
    await token();
    const response = await fetch("/api/state");
    if (response.status === 401) {
      if (staffPage) return signIn();
      await guest11();
      return home();
    }
    if (!response.ok) throw Error();
    await refresh();
    await enter();
  } catch (e) {
    main.innerHTML =
      '<h2>Could not load AeroNexus.</h2><p>Start the Java application and open <a href="http://localhost:8080">localhost:8080</a>.</p>';
    console.error(e);
  }
}
window.addEventListener("unhandledrejection", (e) => {
  alert(e.reason.message || "Please refresh and try again.");
});
