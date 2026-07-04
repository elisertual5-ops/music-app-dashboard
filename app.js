// ---------- Data ----------

const END_DATE = new Date(2026, 6, 4); // 2026-07-04
const DAYS = 14;

const signupSeries = Array.from({ length: DAYS }, (_, i) => {
  const d = new Date(END_DATE);
  d.setDate(d.getDate() - (DAYS - 1 - i));
  return { date: d, value: i === DAYS - 1 ? 3 : 0 };
});

const countries = [
  { code: "GB", value: 1 },
  { code: "PL", value: 1 },
  { code: "US", value: 1 },
];

// ---------- Header timestamp ----------

const updatedAt = document.getElementById("updated-at");
if (updatedAt) {
  updatedAt.textContent = new Date().toLocaleString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

// ---------- Line chart ----------

const SVG_NS = "http://www.w3.org/2000/svg";

function el(name, attrs, parent) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function fmtTick(d) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function fmtLong(d) {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function renderChart() {
  const wrap = document.getElementById("chart");
  if (!wrap) return;
  wrap.innerHTML = "";

  const W = wrap.clientWidth || 1100;
  const H = wrap.clientHeight || 320;
  const pad = { top: 28, right: 30, bottom: 34, left: 46 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const yMax = 3;
  const x = (i) => pad.left + (plotW * i) / (DAYS - 1);
  const y = (v) => pad.top + plotH * (1 - v / yMax);

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}` }, null);
  wrap.appendChild(svg);

  // gridlines + y labels
  for (let v = 0; v <= yMax; v++) {
    el("line", {
      class: "gridline",
      x1: pad.left,
      x2: W - pad.right,
      y1: y(v),
      y2: y(v),
    }, svg);
    const label = el("text", {
      class: "axis-label",
      x: pad.left - 10,
      y: y(v) + 4,
      "text-anchor": "end",
    }, svg);
    label.textContent = v;
  }

  // single x label under the last (only nonzero) point
  const xLabel = el("text", {
    class: "axis-label",
    x: x(DAYS - 1) - 30,
    y: H - 10,
    "text-anchor": "middle",
  }, svg);
  xLabel.textContent = fmtTick(signupSeries[DAYS - 1].date);

  // series line
  const path = signupSeries
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`)
    .join(" ");
  el("path", { class: "series-line", d: path }, svg);

  // endpoint marker + direct label
  const last = signupSeries[DAYS - 1];
  el("circle", {
    class: "series-dot",
    cx: x(DAYS - 1),
    cy: y(last.value),
    r: 5,
  }, svg);
  const pointLabel = el("text", {
    class: "point-label",
    x: x(DAYS - 1),
    y: y(last.value) - 12,
  }, svg);
  pointLabel.textContent = last.value;

  // ----- hover layer: crosshair + tooltip -----
  const tooltip = document.getElementById("chart-tooltip");
  const crosshair = el("line", {
    class: "crosshair",
    y1: pad.top,
    y2: pad.top + plotH,
    x1: -10,
    x2: -10,
    visibility: "hidden",
  }, svg);
  const hoverDot = el("circle", {
    class: "hover-dot",
    r: 5,
    visibility: "hidden",
  }, svg);

  const hit = el("rect", {
    x: pad.left,
    y: pad.top,
    width: plotW,
    height: plotH,
    fill: "transparent",
  }, svg);

  hit.addEventListener("mousemove", (e) => {
    const rect = svg.getBoundingClientRect();
    const scale = W / rect.width;
    const mx = (e.clientX - rect.left) * scale;
    const i = Math.max(
      0,
      Math.min(DAYS - 1, Math.round(((mx - pad.left) / plotW) * (DAYS - 1)))
    );
    const p = signupSeries[i];

    crosshair.setAttribute("x1", x(i));
    crosshair.setAttribute("x2", x(i));
    crosshair.setAttribute("visibility", "visible");
    hoverDot.setAttribute("cx", x(i));
    hoverDot.setAttribute("cy", y(p.value));
    hoverDot.setAttribute("visibility", "visible");

    tooltip.innerHTML = `${fmtLong(p.date)} · <span class="tt-value">${p.value} signup${p.value === 1 ? "" : "s"}</span>`;
    tooltip.hidden = false;
    const cardRect = wrap.parentElement.getBoundingClientRect();
    let left = e.clientX - cardRect.left + 14;
    const top = e.clientY - cardRect.top - 34;
    if (left + tooltip.offsetWidth > cardRect.width - 12) {
      left = e.clientX - cardRect.left - tooltip.offsetWidth - 14;
    }
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  });

  hit.addEventListener("mouseleave", () => {
    crosshair.setAttribute("visibility", "hidden");
    hoverDot.setAttribute("visibility", "hidden");
    tooltip.hidden = true;
  });
}

renderChart();
window.addEventListener("resize", renderChart);

// ---------- Top countries ----------

const countriesWrap = document.getElementById("countries");
if (countriesWrap) {
  const max = Math.max(...countries.map((c) => c.value));
  countriesWrap.innerHTML = countries
    .map(
      (c) => `
      <div class="country-row">
        <span class="country-code">${c.code}</span>
        <div class="country-bar-track">
          <div class="country-bar" style="width:${(c.value / max) * 100}%"></div>
        </div>
        <span class="country-value">${c.value}</span>
      </div>`
    )
    .join("");
}

// ---------- Hash routing ----------

const VIEWS = ["signup", "social", "payments", "support"];

function route() {
  const hash = location.hash.replace("#", "") || "signup";
  const view = VIEWS.includes(hash) ? hash : "signup";

  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.view === view);
  });
  VIEWS.forEach((v) => {
    document.getElementById(`view-${v}`).hidden = v !== view;
  });
  if (view === "signup") renderChart();
}

window.addEventListener("hashchange", route);
route();
