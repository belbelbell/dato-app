/* Lógica: estado, mapa de curiosidad, vistas, composer y eventos */
const KEY = "dato-app-demo-v1";
let S = { mine: [], saved: [] };
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d && Array.isArray(d.mine) && Array.isArray(d.saved)) S = d;
} catch (e) {}
const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
};
let ui = {
  tab: "me",
  who: "me",
  feed: "all",
  own: "all",
  chart: "ring",
  focus: null,
  delta: null,
  fresh: null,
};

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const myNotes = () => [
  ...S.mine,
  ...S.saved
    .map((id) => FEED.find((f) => f.id === id))
    .filter(Boolean)
    .reverse(),
  ...SEED,
];
function counts(u) {
  const c = { ...USERS[u].base };
  (u === "me" ? myNotes() : []).forEach((n) => c[n.cat]++);
  if (u !== "me") FEED.filter((f) => f.by === u).forEach((f) => c[f.cat]++);
  return c;
}
const total = (c) => KEYS.reduce((a, k) => a + c[k], 0);
const shares = (c) => {
  const t = total(c) || 1;
  return Object.fromEntries(KEYS.map((k) => [k, (c[k] / t) * 100]));
};
function rounded(c) {
  // mayor residuo: los porcentajes siempre suman 100
  const s = shares(c),
    r = Object.fromEntries(KEYS.map((k) => [k, Math.floor(s[k])]));
  let left = 100 - KEYS.reduce((a, k) => a + r[k], 0);
  [...KEYS]
    .sort((a, b) => (s[b] % 1) - (s[a] % 1))
    .forEach((k) => {
      if (left > 0 && s[k] > 0) {
        r[k]++;
        left--;
      }
    });
  return r;
}
const affinity = (u) => {
  const a = shares(counts("me")),
    b = shares(counts(u));
  return Math.round(KEYS.reduce((t, k) => t + Math.min(a[k], b[k]), 0));
};
const dec = (v) => v.toFixed(1).replace(".", ",");
const av = (u, cls = "") =>
  `<span class="av ${cls}" style="--c:${USERS[u].c}" aria-hidden="true">${USERS[u].i}</span>`;
const tag = (k) =>
  `<span class="tag" style="--c:${CATS[k].c}"><i class="dot"></i>${CATS[k].n}</span>`;

function card(n, showAuthor) {
  const u = USERS[n.by],
    saved = S.saved.includes(n.id),
    c = CATS[n.cat];
  const safe = /^https?:\/\//i.test(n.url || "");
  const src = n.src
    ? safe
      ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.src)} ↗</a>`
      : `<span>Fuente: ${esc(n.src)}</span>`
    : "";
  return `<article class="note ${ui.fresh === n.id ? "new" : ""}" style="--c:${c.c}">
  ${showAuthor ? `<div class="meta"><button data-act="user" data-v="${n.by}">${av(n.by)}<span><strong>${u.name}</strong><small>${u.h}</small></span></button><span class="pill">${affinity(n.by)}% afín</span></div>` : ""}
  ${tag(n.cat)}<h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
  <div class="sub">${(n.tags || []).map((t) => `<span>#${esc(t)}</span>`).join("")}${src}${!showAuthor && n.by !== "me" && ui.who === "me" ? `<span>Guardada de ${u.h}</span>` : ""}</div>
  ${n.by !== "me" ? `<button class="save" data-act="save" data-v="${n.id}" aria-pressed="${saved}">${saved ? `✓ En tu colección · suma a ${c.n}` : `Guardar en mi colección · + ${c.n}`}</button>` : ""}
  </article>`;
}

/* ---------- Mapa de curiosidad ---------- */
const R = 100,
  C = 2 * Math.PI * R;
function ring() {
  return `<svg viewBox="0 0 240 240" role="img" aria-label="Anillo de intereses; el detalle está en la lista de abajo">
  <circle cx="120" cy="120" r="${R}" fill="none" stroke="#EEEADF" stroke-width="30"/>
  ${KEYS.map((k) => `<circle class="arc" id="arc-${k}" data-act="focus" data-v="${k}" cx="120" cy="120" r="${R}" stroke="${CATS[k].c}" transform="rotate(-90 120 120)" stroke-dasharray="0 ${C}"><title></title></circle>`).join("")}
  </svg><div class="center" id="center"></div>`;
}
function pack(items) {
  const done = [];
  items.forEach((it) => {
    if (!done.length) {
      done.push({ ...it, x: 0, y: 0 });
      return;
    }
    for (let d = 0; d < 600; d += 1.5) {
      for (let j = 0; j < 72; j++) {
        const a = (j / 72) * 2 * Math.PI + done.length * 2,
          x = Math.cos(a) * d * 1.15,
          y = Math.sin(a) * d;
        if (done.every((o) => Math.hypot(o.x - x, o.y - y) >= o.r + it.r + 3)) {
          done.push({ ...it, x, y });
          return;
        }
      }
    }
  });
  return done;
}
function bubbles(c) {
  const s = shares(c),
    p = rounded(c);
  const b = pack(
    KEYS.filter((k) => c[k])
      .sort((a, z) => c[z] - c[a])
      .map((k) => ({ k, r: Math.sqrt(s[k]) * 12 })),
  );
  const x0 = Math.min(...b.map((o) => o.x - o.r)),
    x1 = Math.max(...b.map((o) => o.x + o.r)),
    y0 = Math.min(...b.map((o) => o.y - o.r)),
    y1 = Math.max(...b.map((o) => o.y + o.r));
  const side = Math.max(x1 - x0, y1 - y0) + 6,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  return `<svg viewBox="${cx - side / 2} ${cy - side / 2} ${side} ${side}" role="img" aria-label="Burbujas proporcionales de intereses">
  ${b
    .map(
      (
        o,
      ) => `<g class="bub" data-act="focus" data-v="${o.k}" opacity="${ui.focus && ui.focus !== o.k ? 0.3 : 1}"><title>${CATS[o.k].n}: ${p[o.k]}%</title><circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${CATS[o.k].c}"/>
  ${o.r > 20 ? `<text x="${o.x}" y="${o.y + (o.r > 40 ? 0 : 5)}" text-anchor="middle" font-size="${Math.max(13, o.r * 0.38)}">${p[o.k]}%</text>` : ""}
  ${o.r > 46 ? `<text x="${o.x}" y="${o.y + 19}" text-anchor="middle" font-size="11" style="font-weight:500">${CATS[o.k].n.replace("Historia del ", "H. del ")}</text>` : ""}</g>`,
    )
    .join("")}</svg>`;
}
let lastArcs = {};
function paintRing(c) {
  const s = shares(c),
    p = rounded(c);
  let acc = 0;
  const apply = (k, len, off) => {
    const e = $("#arc-" + k);
    if (!e) return;
    e.style.strokeDasharray = `${len} ${C - len}`;
    e.style.strokeDashoffset = -off;
  };
  Object.entries(lastArcs).forEach(([k, v]) => apply(k, v[0], v[1]));
  $("#main").getBoundingClientRect();
  KEYS.forEach((k) => {
    const full = (s[k] / 100) * C,
      len = Math.max(full - 2.5, 0);
    apply(k, len, acc);
    lastArcs[k] = [len, acc];
    acc += full;
    const e = $("#arc-" + k);
    e.style.opacity = ui.focus && ui.focus !== k ? 0.28 : 1;
    e.style.strokeWidth = ui.focus === k ? 36 : 30;
    e.style.pointerEvents = c[k] ? "stroke" : "none";
    e.querySelector("title").textContent = `${CATS[k].n}: ${p[k]}% (${c[k]} fichas)`;
  });
  centerText(c, ui.focus);
}
function centerText(c, k) {
  const e = $("#center");
  if (!e) return;
  e.innerHTML = k
    ? `<b>${rounded(c)[k]}%</b><span>${CATS[k].n} · ${c[k]} fichas</span>`
    : `<b>${total(c)}</b><span>curiosidades registradas</span>`;
}

function profile() {
  const u = ui.who,
    me = u === "me",
    U = USERS[u],
    c = counts(u),
    p = rounded(c);
  const order = KEYS.filter((k) => c[k]).sort((a, b) => c[b] - c[a]);
  const notes = (me ? myNotes() : FEED.filter((f) => f.by === u)).filter(
    (n) => ui.own === "all" || n.cat === ui.own,
  );
  let aff = "";
  if (!me) {
    const a = rounded(counts("me")),
      sa = shares(counts("me")),
      sb = shares(c);
    const top = [...KEYS]
      .sort((x, y) => Math.min(sa[y], sb[y]) - Math.min(sa[x], sb[x]))
      .slice(0, 2);
    const max = Math.max(...KEYS.map((k) => Math.max(sa[k], sb[k])));
    aff = `<section class="aff" aria-label="Índice de afinidad"><div class="top"><div class="n">${affinity(u)}%</div><div><strong>de afinidad contigo</strong><p>Se cruzan sobre todo en ${CATS[top[0]].n} y ${CATS[top[1]].n}.</p></div></div>
    ${KEYS.filter((k) => a[k] || p[k])
      .map(
        (k) =>
          `<div class="row" style="--c:${CATS[k].c}"><span>${CATS[k].n}</span><span class="bars"><i class="me" style="width:${(sa[k] / max) * 100}%"></i><i style="width:${(sb[k] / max) * 100}%"></i></span><span>${a[k]} · ${p[k]}%</span></div>`,
      )
      .join("")}
    <div class="key"><span><i></i>Tú (primer número)</span><span><i class="o"></i>${U.name.split(" ")[0]}</span></div>
    <p style="margin-top:8px;font-size:11px">Afinidad: suma de la parte que ambos mapas comparten en cada tema.</p></section>`;
  }
  const people = Object.keys(USERS)
    .filter((k) => k !== "me")
    .sort((a, b) => affinity(b) - affinity(a));
  return `<div class="view">
  ${me ? "" : `<button class="back" data-act="tab" data-v="me">← Volver a mi mapa</button>`}
  <div class="who">${av(u, "big")}<div><h1>${U.name}</h1><div class="handle">${U.h} · perfil de ejemplo</div></div></div>
  <p class="bio">${U.bio}</p>
  <div class="stats"><div><b>${total(c)}</b><span>curiosidades</span></div><div><b>${order.length}</b><span>temas</span></div><div><b>${me ? S.saved.length : affinity(u) + "%"}</b><span>${me ? "guardadas de otros" : "afinidad"}</span></div></div>
  ${aff ? aff : ""}
  <section><div class="head"><h2>Mapa de curiosidad</h2><div class="seg" role="group" aria-label="Tipo de mapa">
    <button data-act="chart" data-v="ring" aria-pressed="${ui.chart === "ring"}">Anillo</button><button data-act="chart" data-v="bub" aria-pressed="${ui.chart === "bub"}">Burbujas</button></div></div>
    <div class="sheetcard"><div class="chart">${ui.chart === "ring" ? ring() : bubbles(c)}</div>
    <ul class="legend">${order.map((k) => `<li><button data-act="focus" data-v="${k}" data-hover="${k}" aria-pressed="${ui.focus === k}" style="--c:${CATS[k].c}"><i class="dot"></i><span>${CATS[k].n}${me && ui.delta && ui.delta.k === k ? `<em>${ui.delta.v > 0 ? "+" : ""}${dec(ui.delta.v)} pts</em>` : ""}</span><small>${c[k]} ${c[k] === 1 ? "ficha" : "fichas"}</small><b>${p[k]}%</b></button></li>`).join("")}</ul>
    ${
      order.length < KEYS.length
        ? `<p class="zero">Sin explorar todavía: ${KEYS.filter((k) => !c[k])
            .map((k) => CATS[k].n)
            .join(", ")}.</p>`
        : ""
    }</div></section>
  ${me ? `<section><div class="head"><h2>Mentes afines</h2></div><div class="minds">${people.map((k) => `<button class="mind" data-act="user" data-v="${k}">${av(k)}<b>${affinity(k)}%</b><span>${USERS[k].name.split(" ")[0]}</span></button>`).join("")}</div></section>` : ""}
  <section id="notes"><div class="head"><h2>${me ? "Mi cuaderno" : "Su cuaderno"}</h2></div>
    <div class="chips">${["all", ...order].map((k) => `<button class="chip" data-act="own" data-v="${k}" aria-pressed="${ui.own === k}">${k === "all" ? "Todo" : `<i class="dot" style="--c:${CATS[k].c}"></i>${CATS[k].n}`}</button>`).join("")}</div>
    <p class="muted">${notes.length} fichas recientes a la vista${ui.own === "all" ? ` de ${total(c)}` : ""}</p>
    <div class="list">${notes.map((n) => card(n, false)).join("") || `<div class="empty">No hay fichas recientes de este tema.<br><button data-act="own" data-v="all">Ver todo el cuaderno</button></div>`}</div>
  </section></div>`;
}
function explore() {
  const f = ui.feed;
  const list = FEED.filter(
    (n) => f === "all" || (f === "aff" ? affinity(n.by) >= 60 : n.cat === f),
  );
  return `<div class="view"><h1 class="lead">Datos recientes de la comunidad</h1>
  <p class="muted">Guarda las que quieras conservar. Cada una mueve tu mapa.</p>
  <div class="chips" role="group" aria-label="Filtrar">${["all", "aff", ...KEYS].map((k) => `<button class="chip" data-act="feed" data-v="${k}" aria-pressed="${f === k}">${k === "all" ? "Todo" : k === "aff" ? "✦ Alta afinidad contigo" : `<i class="dot" style="--c:${CATS[k].c}"></i>${CATS[k].n}`}</button>`).join("")}</div>
  ${f === "aff" ? `<p class="muted">Personas con 60% o más de afinidad.</p>` : ""}
  <div class="list">${list.map((n) => card(n, true)).join("") || `<div class="empty">Todavía no hay datos aquí.<br><button data-act="feed" data-v="all">Ver todo</button></div>`}</div></div>`;
}

let lastView = "";
function render() {
  const chips = [...document.querySelectorAll(".chips,.minds")].map((e) => e.scrollLeft);
  const key = ui.tab + ui.who;
  $("#main").innerHTML = ui.tab === "explore" ? explore() : profile();
  if (key === lastView) {
    const v = $(".view");
    v.style.animation = "none";
    document.querySelectorAll(".chips,.minds").forEach((e, i) => (e.scrollLeft = chips[i] || 0));
  } else lastArcs = {};
  lastView = key;
  if (ui.tab === "me" && ui.chart === "ring") paintRing(counts(ui.who));
  $("#navE").toggleAttribute("aria-current", false);
  $("#navM").toggleAttribute("aria-current", false);
  if (ui.tab === "explore") $("#navE").setAttribute("aria-current", "page");
  else if (ui.who === "me") $("#navM").setAttribute("aria-current", "page");
  ui.fresh = null;
}
function go(tab, who = "me") {
  Object.assign(ui, { tab, who, focus: null, own: "all" });
  render();
  window.scrollTo(0, 0);
}

let tt;
function toast(msg, k, from, to) {
  const t = $("#toast");
  t.style.setProperty("--c", CATS[k].c);
  t.innerHTML = `<strong>${msg}</strong><br>${CATS[k].n}: ${dec(from)}% → ${dec(to)}% de tu mapa<div class="t"><i style="width:${from}%"></i></div>`;
  t.classList.add("on");
  t.getBoundingClientRect();
  t.querySelector("i").style.width = to + "%";
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove("on"), 3600);
}
function bump() {
  const n = $("#navM svg");
  n.classList.remove("bump");
  n.getBoundingClientRect();
  n.classList.add("bump");
}
function fly(el, k) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !el.animate) return;
  const a = el.getBoundingClientRect(),
    b = $("#navM svg").getBoundingClientRect(),
    d = document.createElement("i");
  d.className = "crumb";
  d.style.cssText = `--c:${CATS[k].c};left:${a.left + a.width / 2}px;top:${a.top}px`;
  document.body.append(d);
  const dx = b.left - a.left - a.width / 2,
    dy = b.top - a.top;
  d.animate(
    [
      { transform: "translate(0,0)" },
      { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 90}px) scale(1.4)` },
      { transform: `translate(${dx}px,${dy}px) scale(.4)` },
    ],
    { duration: 700, easing: "ease-in-out" },
  ).onfinish = () => {
    d.remove();
    bump();
  };
}
function toggleSave(id, el) {
  const n = FEED.find((f) => f.id === id),
    k = n.cat,
    from = shares(counts("me"))[k],
    had = S.saved.includes(id);
  S.saved = had ? S.saved.filter((x) => x !== id) : [...S.saved, id];
  const to = shares(counts("me"))[k];
  ui.delta = { k, v: to - from };
  persist();
  if (!had) fly(el, k);
  toast(had ? "Quitada de tu colección" : "Guardada en tu colección", k, from, to);
  render();
  const again = document.querySelector(`[data-act=save][data-v="${id}"]`);
  if (again) again.focus({ preventScroll: true });
}

/* ---------- Composer ---------- */
const PROMPTS = [
  "Hoy descubrí que",
  "¿Sabías que",
  "No tenía idea de que",
  "Me quedé pensando en que",
];
let D = { body: "", title: "", cat: null, tags: "", src: "" },
  opener;
function compose() {
  opener = document.activeElement;
  $("#toast").classList.remove("on");
  $("#modal").innerHTML =
    `<div class="veil" data-veil><form class="sheet" role="dialog" aria-modal="true" aria-labelledby="mt" novalidate>
  <div class="head"><h2 id="mt">Nueva anotación</h2><button type="button" class="ghost" data-act="close">Cerrar</button></div>
  <div class="chips">${PROMPTS.map((p) => `<button type="button" class="chip" data-act="prompt" data-v="${p}">${p}…</button>`).join("")}</div>
  <label class="l" for="fBody">Tu curiosidad</label><textarea id="fBody" maxlength="400" placeholder="Hoy descubrí que…">${esc(D.body)}</textarea><div class="count" id="count"></div>
  <label class="l" for="fTitle">Título <span>(opcional, si lo dejas vacío usamos el comienzo)</span></label><input id="fTitle" maxlength="70" value="${esc(D.title)}">
  <div class="l">Categoría principal</div><div class="wrap">${KEYS.map((k) => `<button type="button" class="chip cat" data-act="cat" data-v="${k}" aria-pressed="${D.cat === k}" style="--c:${CATS[k].c}"><i class="dot"></i>${CATS[k].n}</button>`).join("")}</div>
  <label class="l" for="fTags">Etiquetas secundarias <span>(separadas por comas)</span></label><input id="fTags" value="${esc(D.tags)}" placeholder="océano, siglo XIX">
  <label class="l" for="fSrc">Fuente <span>(opcional: link, libro, persona)</span></label><input id="fSrc" value="${esc(D.src)}" placeholder="https://… o «me lo contó mi abuela»">
  <div class="preview" id="preview" aria-live="polite"></div><p class="err" id="err" role="alert"></p>
  <button class="go">Subir dato</button></form></div>`;
  update();
  $("#fBody").focus();
}
function update() {
  D.body = $("#fBody").value;
  D.title = $("#fTitle").value;
  D.tags = $("#fTags").value;
  D.src = $("#fSrc").value;
  $("#count").textContent = `${D.body.length} / 400`;
  if (D.cat) {
    const c = counts("me"),
      a = shares(c)[D.cat];
    c[D.cat]++;
    $("#preview").innerHTML =
      `Al subirla, <strong>${CATS[D.cat].n}</strong> pasa de ${dec(a)}% a <strong>${dec(shares(c)[D.cat])}%</strong> de tu mapa.`;
  } else $("#preview").textContent = "Elige una categoría para ver cómo cambia tu mapa.";
}
function close() {
  $("#modal").innerHTML = "";
  if (opener && opener.isConnected) opener.focus();
}
function submit() {
  const body = D.body.trim();
  if (body.length < 10) {
    $("#err").textContent = "Escribe al menos 10 caracteres de tu curiosidad.";
    $("#fBody").focus();
    return;
  }
  if (!D.cat) {
    $("#err").textContent = "Falta elegir la categoría principal.";
    return;
  }
  const words = body
    .replace(
      /^(hoy descubrí que|¿sabías que|no tenía idea de que|me quedé pensando en que)[\s…]*/i,
      "",
    )
    .split(/\s+/);
  let title =
    D.title.trim() ||
    words
      .slice(0, 7)
      .join(" ")
      .replace(/[.,;:?]+$/, "") + (words.length > 7 ? "…" : "");
  title = title.charAt(0).toUpperCase() + title.slice(1);
  const s = D.src.trim(),
    isUrl = /^https?:\/\/\S+$/i.test(s);
  let label = s;
  if (isUrl) {
    try {
      label = new URL(s).hostname.replace(/^www\./, "");
    } catch (e) {}
  }
  const n = N(
    "u" + Date.now(),
    "me",
    D.cat,
    title,
    body,
    D.tags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 5),
    label,
    isUrl ? s : "",
  );
  const from = shares(counts("me"))[n.cat];
  S.mine.unshift(n);
  persist();
  const to = shares(counts("me"))[n.cat];
  D = { body: "", title: "", cat: null, tags: "", src: "" };
  $("#modal").innerHTML = "";
  Object.assign(ui, {
    tab: "me",
    who: "me",
    own: "all",
    focus: null,
    delta: { k: n.cat, v: to - from },
    fresh: n.id,
    chart: "ring",
  });
  // primero muestra el mapa anterior y luego anima hacia el nuevo
  const keep = S.mine.shift();
  lastView = "";
  render();
  S.mine.unshift(keep);
  ui.fresh = n.id;
  window.scrollTo(0, 0);
  setTimeout(() => {
    render();
    bump();
    toast("Dato subido", n.cat, from, to);
  }, 350);
}

document.addEventListener("click", (e) => {
  if (e.target.hasAttribute && e.target.hasAttribute("data-veil")) return close();
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act,
    v = el.dataset.v;
  if (a === "tab") go(v);
  else if (a === "user") go("me", v);
  else if (a === "feed") {
    ui.feed = v;
    lastView = "";
    render();
  } else if (a === "own") {
    ui.own = v;
    render();
  } else if (a === "chart") {
    ui.chart = v;
    lastArcs = {};
    render();
  } else if (a === "focus") {
    ui.focus = ui.focus === v ? null : v;
    ui.own = ui.focus || "all";
    render();
  } else if (a === "save") toggleSave(v, el);
  else if (a === "compose") compose();
  else if (a === "close") close();
  else if (a === "cat") {
    D.cat = v;
    document.querySelectorAll(".cat").forEach((b) => b.setAttribute("aria-pressed", b === el));
    $("#err").textContent = "";
    update();
  } else if (a === "prompt") {
    const t = $("#fBody"),
      rx = new RegExp("^(" + PROMPTS.map((p) => p.replace("?", "\\?")).join("|") + ")\\s*");
    t.value = (v + " " + t.value.replace(rx, "")).slice(0, 400);
    update();
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
  } else if (a === "reset") {
    S = { mine: [], saved: [] };
    persist();
    ui.delta = null;
    ui.feed = "all";
    lastView = "";
    go("me");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.closest(".sheet")) update();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  update();
  submit();
});
document.addEventListener("mouseover", (e) => {
  const h = e.target.closest("[data-hover],.arc");
  if (h && ui.chart === "ring") centerText(counts(ui.who), h.dataset.hover || h.dataset.v);
});
document.addEventListener("mouseout", (e) => {
  if (e.target.closest("[data-hover],.arc") && ui.chart === "ring")
    centerText(counts(ui.who), ui.focus);
});
document.addEventListener("keydown", (e) => {
  const f = $(".sheet");
  if (!f) return;
  if (e.key === "Escape") close();
  if (e.key === "Tab") {
    const l = [...f.querySelectorAll("button,input,textarea")],
      i = l.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      l[l.length - 1].focus();
    } else if (!e.shiftKey && i === l.length - 1) {
      e.preventDefault();
      l[0].focus();
    }
  }
});
render();
