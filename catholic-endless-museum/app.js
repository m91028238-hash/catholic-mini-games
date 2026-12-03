import { EXHIBITS, GALLERIES, PLACES, createMuseum } from "./museum.js";

const canvas = document.getElementById("view");
const menu = document.getElementById("menu");
const sheet = document.getElementById("sheet");
const where = document.getElementById("where");
const near = document.getElementById("near");
let entered = false;
let mode = "";
let inspectId = null;
let nearId = null;

const api = createMuseum(canvas, {
  onNote(text) {
    near.hidden = !text;
    near.textContent = text;
  },
  onNear(id) {
    nearId = id;
  },
  onInspect(id) {
    inspectId = id;
    if (id) openInspect();
    else if (mode === "inspect") closeSheet();
  },
  onGallery(name) {
    where.textContent = name;
  },
});

function enter() {
  entered = true;
  menu.classList.remove("open");
  api.setBlocked(false);
}

function closeSheet() {
  mode = "";
  sheet.classList.remove("open");
  sheet.innerHTML = "";
  if (entered && !inspectId) api.setBlocked(false);
}

function button(label, fn) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  el.addEventListener("click", fn);
  return el;
}

function openCatalogue() {
  mode = "catalogue";
  inspectId = null;
  api.endInspect();
  api.setBlocked(true);
  sheet.innerHTML = "";
  const actions = document.createElement("div");
  actions.className = "museum-actions";
  actions.append(button("Close", closeSheet));
  const input = document.createElement("input");
  input.placeholder = "Search name, place, material, saint";
  input.setAttribute("aria-label", "Search the catalogue");
  const filters = document.createElement("div");
  filters.className = "museum-actions";
  const list = document.createElement("ul");
  list.className = "museum-list";
  let filter = "all";
  function paint() {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    list.innerHTML = "";
    for (const item of EXHIBITS) {
      if (filter !== "all" && item.gallery !== filter) continue;
      const blob = [item.name, item.period, item.date, item.materials, item.where, item.kind, item.sources, ...item.status, ...item.text].join(" ").toLowerCase();
      if (!words.every((word) => blob.includes(word))) continue;
      const li = document.createElement("li");
      li.append(button(item.name, () => {
        entered = true;
        menu.classList.remove("open");
        api.gotoExhibit(item.id);
        api.inspect(item.id);
      }));
      list.append(li);
    }
  }
  filters.append(button("All", () => { filter = "all"; paint(); }));
  for (const gallery of GALLERIES) filters.append(button(gallery.letter, () => { filter = gallery.id; paint(); }));
  input.addEventListener("input", paint);
  const places = document.createElement("div");
  places.innerHTML = "<h2>Surveyed places</h2><p>Named here, not rebuilt. These are measured sites. This hall does not copy their scans.</p>";
  const placeList = document.createElement("ul");
  placeList.className = "museum-list";
  for (const place of PLACES) {
    const li = document.createElement("li");
    li.append(button(`${place.name} — ${place.place}`, () => {
      entered = true;
      menu.classList.remove("open");
      closeSheet();
      api.gotoPlace(place.id);
    }));
    placeList.append(li);
  }
  const rooms = document.createElement("p");
  rooms.innerHTML = 'The measured interiors stay where they were: <a href="https://m91028238-hash.github.io/catholic-endless-museum/?v=13">open the surveyed rooms</a>.';
  sheet.append(actions, input, filters, list, places, placeList, rooms);
  sheet.classList.add("open");
  paint();
}

function openMap() {
  mode = "map";
  api.setBlocked(true);
  sheet.innerHTML = "";
  const actions = document.createElement("div");
  actions.className = "museum-actions";
  actions.append(button("Close", closeSheet));
  const list = document.createElement("ul");
  list.className = "museum-list";
  for (const item of GALLERIES) {
    const li = document.createElement("li");
    li.append(button(`${item.letter}. ${item.name}`, () => {
      entered = true;
      menu.classList.remove("open");
      api.gotoGallery(item.id);
      closeSheet();
    }));
    list.append(li);
  }
  sheet.append(actions, list);
  sheet.classList.add("open");
}

function openInspect() {
  const exhibit = EXHIBITS.find((item) => item.id === inspectId);
  if (!exhibit) return;
  mode = "inspect";
  menu.classList.remove("open");
  sheet.innerHTML = "";
  const actions = document.createElement("div");
  actions.className = "museum-actions";
  actions.append(
    button("Back to gallery", () => api.endInspect()),
    button("Turn", () => api.nudge(0.45, 0)),
    button("Tilt", () => api.nudge(0, -0.35)),
    button("Closer", () => api.setDist(-0.22)),
    button("Farther", () => api.setDist(0.22)),
    button("Reset view", () => api.restore()),
  );
  const title = document.createElement("h2");
  title.textContent = exhibit.name;
  const period = document.createElement("p");
  period.textContent = exhibit.period;
  const status = document.createElement("ul");
  status.className = "museum-status";
  for (const item of exhibit.status) {
    const li = document.createElement("li");
    li.textContent = item;
    status.append(li);
  }
  const date = document.createElement("p");
  date.textContent = exhibit.date;
  const facts = document.createElement("p");
  facts.textContent = `${exhibit.dimensions} · ${exhibit.materials}`;
  const whereNow = document.createElement("p");
  whereNow.textContent = exhibit.where;
  sheet.append(actions, title, period, status, date, facts, whereNow);
  for (const paragraph of exhibit.text) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    sheet.append(p);
  }
  const sources = document.createElement("p");
  sources.textContent = exhibit.sources;
  sheet.append(sources);
  sheet.classList.add("open");
}

document.getElementById("enter").addEventListener("click", enter);
document.getElementById("search").addEventListener("click", openCatalogue);
document.getElementById("catalogue").addEventListener("click", () => (mode === "catalogue" ? closeSheet() : openCatalogue()));
document.getElementById("map").addEventListener("click", () => (mode === "map" ? closeSheet() : openMap()));
where.addEventListener("click", () => (entered ? openMap() : enter()));
near.addEventListener("click", () => { if (nearId) api.inspect(nearId); });

const joy = document.getElementById("joy");
const knob = document.getElementById("knob");
function moveJoy(clientX, clientY, rect) {
  const dx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
  const dy = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
  const len = Math.hypot(dx, dy) || 1;
  const scale = len > 1 ? 1 / len : 1;
  const x = Math.max(-1, Math.min(1, dx * scale));
  const z = Math.max(-1, Math.min(1, -dy * scale));
  knob.style.transform = `translate(${x * 28}px, ${-z * 28}px)`;
  api.setMove(x, z);
}
joy.addEventListener("pointerdown", (event) => {
  joy.setPointerCapture(event.pointerId);
  moveJoy(event.clientX, event.clientY, joy.getBoundingClientRect());
});
joy.addEventListener("pointermove", (event) => {
  if (!joy.hasPointerCapture(event.pointerId)) return;
  moveJoy(event.clientX, event.clientY, joy.getBoundingClientRect());
});
joy.addEventListener("pointerup", (event) => {
  knob.style.transform = "translate(0px, 0px)";
  api.setMove(0, 0);
  if (joy.hasPointerCapture(event.pointerId)) joy.releasePointerCapture(event.pointerId);
});
