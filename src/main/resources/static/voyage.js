const fieldNotes = {
  CCU: [9, stories[0][2]],
  GOI: [
    5,
    "Start with the colourful lanes of Fontainhas, then head west for a sunset on the beach.",
  ],
  DXB: [10, stories[1][2]],
  BOM: [
    2,
    "Catch the first boats from the Gateway of India. Finish with a walk along Marine Drive.",
  ],
  BLR: [
    0,
    "Explore Cubbon Park in the morning and stop for filter coffee before a stroll past Vidhana Soudha.",
  ],
  BKK: [
    3,
    "Take a river ferry to Wat Arun, then follow the flower stalls through Pak Khlong Talat.",
  ],
  HYD: [
    4,
    "Walk from Charminar to Laad Bazaar and pause for Irani chai and biscuits.",
  ],
  SIN: [11, stories[2][2]],
  DEL: [
    1,
    "Start at India Gate, then spend a slow afternoon among the tombs and gardens of Lodhi Garden.",
  ],
  MAA: [
    6,
    "Watch the fishing boats at Marina Beach before exploring Mylapore over breakfast.",
  ],
};
function picture8(i, label) {
  return `<div role="img" aria-label="${label}" class="scene8" style="background-position:${(i % 3) * 50}% ${i > 8 ? 50 : Math.floor(i / 3) * 50}%;${i > 8 ? "background-image:url(postcards.png);background-size:301% auto" : ""}"></div>`;
}
function tiles8(items) {
  return (
    '<div class="tiles8">' +
    items
      .map(
        ([title, desc, action]) =>
          `<button onclick="${action}"><b>${title} →</b><span>${desc}</span></button>`,
      )
      .join("") +
    "</div>"
  );
}
function saved8() {
  return JSON.parse(localStorage.getItem("cities8:" + state.user) || "[]");
}
function cards8(from, max, only) {
  const saved = saved8();
  return (
    Object.keys(fieldNotes)
      .filter((to) => to !== from && (!only || saved.includes(to)))
      .map((to) => [
        to,
        Math.min(
          ...data.flights({ from, to, date: tomorrow }).map((f) => f.price),
        ),
      ])
      .filter(([, n]) => n <= max)
      .map(
        ([to, n]) =>
          `<article>${picture8(fieldNotes[to][0], cities[to])}<div class="row"><h2>${cities[to]}</h2><button aria-label="Save ${cities[to]}" aria-pressed="${saved.includes(to)}" onclick="save8('${to}')">${saved.includes(to) ? "♥" : "♡"}</button></div><p>${fieldNotes[to][1]}</p><button onclick="fly8('${from}','${to}')">${from} → ${to}　${money(n)} →</button></article>`,
      )
      .join("") ||
    "<p>No matches. Try another budget or turn off Saved only.</p>"
  );
}
function gallery8() {
  document.querySelector("#cards8").innerHTML = cards8(
    document.querySelector("#origin8").value,
    +document.querySelector("#limit8").value,
    document.querySelector("#saved8").getAttribute("aria-pressed") === "true",
  );
}
function save8(to) {
  let a = saved8();
  localStorage.setItem(
    "cities8:" + state.user,
    JSON.stringify(a.includes(to) ? a.filter((x) => x !== to) : a.concat(to)),
  );
  gallery8();
}
async function fly8(from, to) {
  await refresh();
  query = { from, to, date: tomorrow };
  count = 1;
  business = round = false;
  back = "";
  results();
}
function packing8() {
  const key = "packing8:" + state.user,
    saved = JSON.parse(localStorage.getItem(key) || "[]");
  main.innerHTML = `<button onclick="home()">← Book</button><h2 class="display">Ready for <i>departure?</i></h2><p>Personal checklist · Saved in this browser</p><output id="done8"></output><section id="pack8">${["Verify travel documents", "Review baggage allowance", "Confirm your seat and meal", "Complete check-in in My trips", "Save your boarding pass", "Check the gate on your pass"].map((task, i) => `<label class="line8"><input type="checkbox" ${saved[i] ? "checked" : ""}> ${task}</label>`).join("")}</section><button onclick="trips()">My trips →</button> <button id="reset8">Clear checklist</button>`;
  const boxes = [...main.querySelectorAll("#pack8 input")];
  function update() {
    const a = boxes.map((b) => b.checked);
    localStorage.setItem(key, JSON.stringify(a));
    main.querySelector("#done8").textContent =
      a.filter(Boolean).length + " of " + a.length + " complete";
  }
  boxes.forEach((b) => (b.onchange = update));
  main.querySelector("#reset8").onclick = () => {
    boxes.forEach((b) => (b.checked = false));
    update();
  };
  update();
  scrollTo(0, 0);
}
