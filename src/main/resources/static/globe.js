// Approximate airport positions, in longitude and latitude. Animation is a visual replay.
const airports = {
  BLR: [77.71, 13.2],
  CCU: [88.45, 22.65],
  DEL: [77.1, 28.56],
  BOM: [72.87, 19.09],
  DXB: [55.36, 25.25],
  SIN: [103.99, 1.36],
  HYD: [78.43, 17.24],
  GOI: [73.83, 15.38],
  MAA: [80.17, 12.99],
  BKK: [100.75, 13.69],
};
function radar(routes) {
  const flights = routes || opsData().flights;
  if (!flights.length) return staffPage ? adminHome() : home();
  main.innerHTML = `<div class="row"><div><small>Route explorer / Simulation</small><h2 class="display">${routes ? "Find your <i>fare.</i>" : "In <i>orbit.</i>"}</h2></div><button onclick="${state.demo ? "tour()" : state.admin ? "operations(3)" : "home()"}">${state.demo ? "Back to tour" : state.admin ? "Command centre" : "Back to booking"}</button></div>
 <section class="earth"><div><canvas width="1120" height="940" tabindex="0" aria-label="Route globe. Drag or use the arrow keys to rotate."></canvas>
 <div class="row"><button id="motion">Pause</button><button id="scale">World view</button><button id="centre">Recenter</button></div></div>
 <aside><small>SkySphere · Routes</small><div class="planes">${flights.map((f) => `<button>${routes ? cities[f.to] + " · " + money(f.price) : f.id + "　" + f.from + " → " + f.to}</button>`).join("")}</div><div id="telemetry"></div>
 <p>Drag to rotate. The moving aircraft illustrates a route, independent of actual service status.</p></aside></section>`;
  const canvas = main.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    base = document.createElement("canvas");
  base.width = 1120;
  base.height = 940;
  const bg = base.getContext("2d"),
    proj = geo
      .geoOrthographic()
      .translate([560, 470])
      .clipAngle(90)
      .precision(0.6),
    path = geo.geoPath(proj, bg),
    grid = geo.geoGraticule10();
  const buttons = main.querySelectorAll(".planes button"),
    motion = main.querySelector("#motion"),
    scale = main.querySelector("#scale");
  let current = 0,
    world = false,
    lat,
    lon,
    move,
    progress = 0.38,
    running = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    drag,
    previous = 0;
  function visible(point) {
    return geo.geoDistance(point, [lon, lat]) < Math.PI / 2;
  }
  function drawBase() {
    const radius = world ? 438 : 1190;
    proj.rotate([-lon, -lat, 0]).scale(radius);
    bg.clearRect(0, 0, 1120, 940);
    const sea = bg.createRadialGradient(400, 350, 0, 560, 470, radius);
    sea.addColorStop(0, "#103958");
    sea.addColorStop(0.94, "#071c32");
    sea.addColorStop(1, "#266381");
    function paint(feature, fill, stroke, width) {
      bg.beginPath();
      path(feature);
      if (fill) {
        bg.fillStyle = fill;
        bg.fill();
      }
      bg.lineWidth = width;
      bg.strokeStyle = stroke;
      bg.stroke();
    }
    paint({ type: "Sphere" }, sea, "#77c8dd", 2);
    paint(continents, "#265169", "#6798a9", 1);
    paint(grid, null, "#b3f2fe26", 1);
    const f = flights[current];
    for (const g of flights)
      paint(
        { type: "LineString", coordinates: [airports[g.from], airports[g.to]] },
        null,
        "#89d9d0aa",
        2,
      );
    paint(
      { type: "LineString", coordinates: [airports[f.from], airports[f.to]] },
      null,
      "#ff9667",
      5,
    );
    for (const [code, point] of Object.entries(airports)) {
      if (!visible(point)) continue;
      const [x, y] = proj(point),
        featured = code === f.from || code === f.to;
      bg.fillStyle = featured ? "#ff8353" : "#9bdbde";
      bg.beginPath();
      bg.arc(x, y, featured ? 10 : 5, 0, 7);
      bg.fill();
      if (
        featured ||
        (!world && ["BKK", "SIN", "CCU", "DXB", "DEL", "BOM"].includes(code))
      ) {
        bg.font = featured ? "bold 30px Manrope" : "20px Plex";
        bg.textAlign = "center";
        bg.lineWidth = 6;
        bg.strokeStyle = "#082136";
        bg.strokeText(code, x, y - 18);
        bg.fillStyle = "#fff";
        bg.fillText(code, x, y - 18);
      }
    }
    draw();
  }
  function draw() {
    ctx.clearRect(0, 0, 1120, 940);
    ctx.drawImage(base, 0, 0);
    const point = move(progress);
    if (!visible(point)) return;
    const [x, y] = proj(point),
      [u, v] = proj(move(progress + 0.001));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(v - y, u - x));
    ctx.fillStyle = "white";
    ctx.shadowColor = "#002235";
    ctx.shadowBlur = 12;
    ctx.fill(
      new Path2D(
        "M30 0 Q28 -4 17 -4 L7 -4 -10 -24 -16 -24 -5 -3 -20 -2 -26 -9 -29 -9 -26 0 -29 9 -26 9 -20 2 -5 3 -16 24 -10 24 7 4 17 4 Q28 4 30 0",
      ),
    );
    ctx.restore();
  }
  function focus(i) {
    current = i;
    const f = flights[i];
    move = geo.geoInterpolate(airports[f.from], airports[f.to]);
    [lon, lat] = move(0.5);
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    main.querySelector("#telemetry").innerHTML =
      `<h3>${cities[f.from]} → ${cities[f.to]}</h3><p>${f.date}　 /　${f.time} local</p><p>${f.plane || "Network"} · Gate ${currentGate(f)} · ${f.status || "Booked"}</p><strong>${Math.round(move.distance * 6371).toLocaleString("en-IN")} km</strong><small>Great-circle estimate</small>`;
    if (routes) {
      const details = main.querySelector("#telemetry");
      details.innerHTML = `<h3>${cities[f.from]} → ${cities[f.to]}</h3><p>${fieldNotes[f.to][1]}</p><p>${f.date} · From ${money(f.price)}</p><button class="primary">See flights →</button>`;
      details.querySelector("button").onclick = () => bookDeal12(f);
    }
    drawBase();
  }
  buttons.forEach((b, i) => (b.onclick = () => focus(i)));
  main.querySelector("#centre").onclick = () => focus(current);
  scale.onclick = () => {
    world = !world;
    scale.textContent = world ? "Regional view" : "World view";
    focus(current);
  };
  function rotate(dx, dy) {
    lon -= dx;
    lat = Math.max(-85, Math.min(85, lat + dy));
    drawBase();
  }
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const k = (world ? 155 : 53) / canvas.clientWidth;
    rotate((e.clientX - drag[0]) * k, (e.clientY - drag[1]) * k);
    drag = [e.clientX, e.clientY];
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      rotate(
        e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0,
        e.key === "ArrowUp" ? -5 : e.key === "ArrowDown" ? 5 : 0,
      );
    }
  };
  function animate(time) {
    if (!canvas.isConnected || !running) return;
    if (time - previous > 32) {
      progress = (progress + Math.min(80, time - previous) / 18000) % 1;
      draw();
      previous = time;
    }
    requestAnimationFrame(animate);
  }
  function play() {
    motion.textContent = running ? "Pause" : "Play";
    if (running) requestAnimationFrame(animate);
  }
  motion.onclick = () => {
    running = !running;
    play();
  };
  focus(0);
  play();
  window.scrollTo(0, 0);
}
