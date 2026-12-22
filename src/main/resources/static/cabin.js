import * as T from "./three.js";
export function cabin(index, el) {
  const canvas = el.querySelector("canvas");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.1, 110);
  scene.add(new T.HemisphereLight(0xfff6e4, 0x6686ab, 2.1));
  const sun = new T.DirectionalLight(0xfff5e3, 2.9);
  sun.position.set(-4, 8, 6);
  scene.add(sun);
  const parts = [],
    seats = [],
    rows = business ? 4 : 10,
    depth = rows * 1.25 + 2;
  function block(w, h, d, x, y, z, color, parent = scene) {
    const obj = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color, roughness: 0.63 }),
    );
    obj.position.set(x, y, z);
    parent.add(obj);
    parts.push(obj);
    return obj;
  }
  block(7.8, 0.17, depth, 0, 0, 0, 0x46556b);
  block(1.03, 0.02, depth, 0, 0.095, 0, 0xa1aab5);
  for (const k of [-1, 1]) {
    block(0.19, 0.7, depth, k * 3.87, 0.4, 0, 0xe6e0d5);
    block(0.05, 0.02, depth, k * 0.53, 0.11, 0, 0xff9c57);
    for (let j = 0; j < rows; j++) {
      const z = (j - (rows - 1) / 2) * 1.25;
      block(0.12, 0.43, 0.46, k * 3.85, 0.93, z, 0x98ddff);
    }
  }
  for (let row = 0; row < rows; row++)
    for (let j = 0; j < 6; j++) {
      const id = row + (business ? 11 : 1) + "ABCDEF"[j];
      const group = new T.Group();
      group.position.set(
        (j - 2.5) * 1.02 + (j < 3 ? -0.51 : 0.51),
        0,
        (row - (rows - 1) / 2) * 1.25,
      );
      const unavailable =
        taken(legs[index], id) || ["2B", "4F", "6A", "7C"].includes(id);
      const color = unavailable
        ? 0x78818a
        : chosen[index].includes(id)
          ? 0xff5824
          : 0x0b4566;
      const before = parts.length;
      block(0.65, 0.28, 0.5, 0, 0.26, 0, 0x283545, group);
      block(0.83, 0.19, 0.83, 0, 0.5, 0, color, group);
      block(0.84, 0.91, 0.18, 0, 0.89, 0.37, color, group).rotation.x = 0.12;
      block(
        0.6,
        0.23,
        0.21,
        0,
        1.26,
        0.36,
        unavailable ? 0x9c9c9c : 0xffefd6,
        group,
      );
      for (const k of [-1, 1])
        block(0.082, 0.08, 0.68, k * 0.434, 0.7, 0.04, 0xddd8d0, group);
      for (const piece of parts.slice(before)) {
        piece.userData = { id, unavailable };
        seats.push(piece);
      }
      scene.add(group);
    }
  let angle = 0.32;
  function render() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const r = (business ? 13 : 21) * Math.max(1, 1 / cam.aspect);
    cam.position.set(
      Math.sin(angle) * r * 0.63,
      r * 0.79,
      Math.cos(angle) * r * 0.63,
    );
    cam.lookAt(0, 0.5, 0);
    renderer.render(scene, cam);
  }
  const observer = new ResizeObserver(render);
  observer.observe(canvas);
  const ray = new T.Raycaster();
  function hit(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      cam,
    );
    return ray.intersectObjects(seats, false)[0]?.object.userData;
  }
  canvas.onpointermove = (e) => {
    const s = hit(e);
    el.querySelector("output").textContent = s
      ? s.id + (s.unavailable ? " · Taken" : " · Select seat")
      : "Pick a seat";
  };
  canvas.onclick = (e) => {
    const s = hit(e);
    if (s && !s.unavailable) pick(index, s.id);
  };
  el.querySelector("input").oninput = (e) => {
    angle = +e.target.value;
    render();
  };
  const watch = new MutationObserver(() => {
    if (!canvas.isConnected) {
      watch.disconnect();
      observer.disconnect();
      for (const mesh of parts) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    }
  });
  watch.observe(main, { childList: true, subtree: true });
  render();
}
