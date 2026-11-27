/* Cool Beauty Supply — dev redesign */
(() => {
  const data = window.CBS || { cats: [], products: [], brands: [] };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const media = (id, w, h, mode = "fit") => `https://static.wixstatic.com/media/${id}/v1/${mode}/w_${w},h_${h},q_85/file.webp`;

  document.documentElement.classList.remove("no-js");

  /* ---------- Sticky nav + mobile menu ---------- */
  const nav = $("[data-nav]");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  const toggle = $("[data-nav-toggle]"), links = $("#nav-links");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", open);
    links.classList.toggle("is-open", open);
  });
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) { toggle.setAttribute("aria-expanded", "false"); links.classList.remove("is-open"); }
  });

  /* ---------- Hours, holidays & live open/closed (store is on Eastern time) ---------- */
  // Regular [open, close] in minutes after midnight; index 0 = Sunday
  const HOURS = [[660, 1080], [570, 1200], [570, 1200], [570, 1200], [570, 1200], [570, 1200], [570, 1200]];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const HOL = Object.assign({ recurring: [], oneOff: [] }, window.CBS_HOLIDAYS);
  const pad = (n) => String(n).padStart(2, "0");
  const toMin = (t) => { const [h, m = "0"] = String(t).split(":"); return +h * 60 + +m; };
  const fmt = (m) => {
    const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM", h12 = ((h + 11) % 12) + 1;
    return mm ? `${h12}:${pad(mm)} ${ap}` : `${h12} ${ap}`;
  };
  // Calendar dates are UTC-midnight Dates holding the store's local year-month-day
  const addDays = (dt, n) => new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + n));
  const shortDate = (dt) => dt.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  function nthDow(y, m, n, dow) { // n = 1..5, or -1 for the last one
    if (n > 0) { const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + ((dow - first + 7) % 7) + (n - 1) * 7; }
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate(), last = new Date(Date.UTC(y, m - 1, dim)).getUTCDay();
    return dim - ((last - dow + 7) % 7);
  }
  function easter(y) { // Anonymous Gregorian algorithm → [month, day]
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
  }
  function resolve(rule, y) {
    if (/^\d\d-\d\d$/.test(rule)) return rule.split("-").map(Number);
    if (rule === "thanksgiving") return [11, nthDow(y, 11, 4, 4)];
    if (rule === "easter") return easter(y);
    const n = /^nth:(-?\d):(\d):(\d{1,2})$/.exec(rule);
    return n ? [+n[3], nthDow(y, +n[3], +n[1], +n[2])] : null;
  }
  function holidayOn(dt) {
    const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), key = `${y}-${pad(m)}-${pad(d)}`;
    return HOL.oneOff.find((h) => h.date === key) ||
      HOL.recurring.find((h) => { const r = resolve(h.date, y); return r && r[0] === m && r[1] === d; }) || null;
  }
  function hoursOn(dt) {
    const h = holidayOn(dt);
    if (h) return h.closed ? { closed: true, holiday: h } : { o: toMin(h.open), c: toMin(h.close), holiday: h };
    const [o, c] = HOURS[dt.getUTCDay()];
    return { o, c, holiday: null };
  }
  function storeNow() {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Indiana/Indianapolis", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(window.CBS_NOW || new Date());
    const get = (t) => +parts.find((p) => p.type === t).value;
    return { date: new Date(Date.UTC(get("year"), get("month") - 1, get("day"))), mins: (get("hour") % 24) * 60 + get("minute") };
  }
  function upcomingHolidays(from, days) {
    const out = [];
    for (let i = 0; i <= days; i++) { const dt = addDays(from, i), h = hoursOn(dt); if (h.holiday) out.push({ dt, i, ...h }); }
    return out;
  }
  const holidayHours = (h) => (h.closed ? "Closed" : `${fmt(h.o)} – ${fmt(h.c)}`);

  function renderHours() {
    const { date, mins } = storeNow(), today = hoursOn(date);
    const open = !today.closed && mins >= today.o && mins < today.c;
    let text;
    if (open) {
      const why = today.holiday ? `${today.holiday.name} hours` : "Open now";
      text = today.c - mins <= 45 ? `Closing soon · ${fmt(today.c)}` : `${why} · until ${fmt(today.c)}`;
    } else if (!today.closed && mins < today.o) {
      text = `Closed · opens ${fmt(today.o)}`;
    } else {
      let i = 1, next = hoursOn(addDays(date, 1));
      while (next.closed && i < 14) next = hoursOn(addDays(date, ++i));
      const when = i === 1 ? "tomorrow" : DAYS[addDays(date, i).getUTCDay()].slice(0, 3);
      text = `${today.closed && today.holiday ? `Closed for ${today.holiday.name}` : "Closed"} · opens ${when} ${fmt(next.o)}`;
    }
    $$("[data-status]").forEach((el) => {
      el.classList.toggle("is-open", open); el.classList.toggle("is-closed", !open);
      $("[data-status-text]", el).textContent = text;
    });
    // Next 7 days starting today, with holidays applied
    const hoursList = $("[data-hours]");
    if (hoursList) hoursList.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const dt = addDays(date, i), h = hoursOn(dt), name = DAYS[dt.getUTCDay()];
      const label = h.holiday ? `${name} · ${esc(h.holiday.name)}` : i === 0 ? `${name} · Today` : name;
      return `<li class="${i === 0 ? "is-today" : ""} ${h.holiday ? "is-holiday" : ""}"><span>${label}</span><span>${holidayHours(h)}</span></li>`;
    }).join("");
    // Upcoming holidays (next ~5 months)
    const box = $("[data-holidays]");
    if (box) {
      const up = upcomingHolidays(date, 150).slice(0, 4);
      box.hidden = !up.length;
      $("ul", box).innerHTML = up.map((h) =>
        `<li><span><b>${esc(h.holiday.name)}</b><small>${h.i === 0 ? "Today" : shortDate(h.dt)}</small></span><span>${holidayHours(h)}</span></li>`).join("");
    }
  }
  renderHours(); setInterval(renderHours, 60000);

  // Holiday heads-up in the announcement bar (within 10 days)
  {
    const soon = upcomingHolidays(storeNow().date, 10)[0], track = $(".promo__track");
    if (soon && track) {
      const when = soon.i === 0 ? "today" : soon.i === 1 ? "tomorrow" : shortDate(soon.dt);
      const msg = soon.closed ? `📅 Closed ${when} for ${soon.holiday.name}` : `📅 ${soon.holiday.name} hours ${when}: ${holidayHours(soon)}`;
      track.insertAdjacentHTML("afterbegin", `<span><strong>${esc(msg)}</strong></span>`);
    }
  }

  /* ---------- Marquees: duplicate content for a seamless loop ---------- */
  $$("[data-marquee]").forEach((t) => { t.innerHTML += t.innerHTML; });

  /* ---------- Categories (bento grid) ---------- */
  const FEATURE = { braid: "00df66_02ce340f355345eaa3c3fff05d2538d2~mv2.jpg" }; // model shot from the current homepage
  const order = ["braid", "products", "weave", "human", "crochet", "boho", "lashes", "clip-human", "clip-syn", "appliances", "tools", "bonnets", "durags", "mens", "kids"];
  const cats = order.map((k) => data.cats.find((c) => c.key === k)).filter(Boolean);
  const arrow = `<span class="cat__arrow" aria-hidden="true">→</span>`;
  const catsEl = $("[data-cats]");
  if (catsEl) catsEl.innerHTML = cats.map((c) => {
    const count = c.count ? `${c.count} ${c.unit || "items"}` : "Shop now";
    if (c.key === "products") {
      return `<a class="cat cat--type cat--wide reveal" href="/brands/">${arrow}
        <span class="cat__big">${c.brands || c.count}</span><span class="cat__name">Hair care brands, A–Z</span>
        <span class="cat__count">Shampoo, edge control, gels, oils, color & more</span></a>`;
    }
    const feature = FEATURE[c.key];
    const cls = feature ? "cat cat--feature" : c.key === "lashes" ? "cat cat--wide" : "cat";
    const img = feature ? media(feature, 800, 800, "fill") : c.cover ? media(c.cover, 420, 420) : "";
    return `<a class="${cls} reveal" href="/shop/${c.key}/">${arrow}
      ${img ? `<img src="${img}" alt="" loading="lazy" decoding="async">` : ""}
      <span class="cat__name">${esc(c.name)}</span><span class="cat__count">${count}</span></a>`;
  }).join("");
  const footCats = $("[data-footer-cats]");
  if (footCats) footCats.innerHTML = cats.map((c) => `<li><a href="/shop/${c.key}/">${esc(c.name)}</a></li>`).join("");

  /* ---------- Product browser (home page only) ---------- */
  if ($("[data-grid]")) {
  const PAGE = 24;
  const catName = Object.fromEntries(data.cats.map((c) => [c.key, c.name]));
  // Round-robin across departments so "All" shows a mix, not 20 lashes in a row
  const buckets = {};
  data.products.forEach((p) => (buckets[p.c] ||= []).push(p));
  const mixed = [];
  for (let i = 0, added = true; added; i++) {
    added = false;
    for (const k of order) { const b = buckets[k]; if (b && b[i]) { mixed.push(b[i]); added = true; } }
  }
  const state = { cat: "all", q: "", shown: PAGE };
  const chipKeys = ["all", ...order.filter((k) => buckets[k])];
  $("[data-chips]").innerHTML = chipKeys.map((k) =>
    `<button class="chip" role="tab" data-cat="${k}" aria-selected="${k === "all"}">${k === "all" ? "All" : esc(catName[k])}</button>`).join("");

  const grid = $("[data-grid]"), more = $("[data-more]"), note = $("[data-results-note]");
  function filtered() {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return mixed.filter((p) => (state.cat === "all" || p.c === state.cat) &&
      words.every((w) => (p.n + " " + catName[p.c]).toLowerCase().includes(w)));
  }
  function renderGrid() {
    const list = filtered(), slice = list.slice(0, state.shown);
    grid.innerHTML = slice.length ? slice.map((p, i) => `
      <a class="card" href="/product/${p.u}/" style="animation-delay:${Math.min(i % PAGE, 12) * 30}ms">
        <div class="card__img">${p.s ? "" : `<span class="card__tag">Sold out online</span>`}
          <img src="${media(p.i, 400, 400)}" alt="" loading="lazy" decoding="async" width="400" height="400"></div>
        <div class="card__body"><span class="card__name">${esc(p.n)}</span>
          <div class="card__foot"><span class="card__price">${esc(p.p)}</span><span class="card__buy">View <span aria-hidden="true">→</span></span></div></div>
      </a>`).join("")
      : `<div class="empty"><strong>Nothing online matches “${esc(state.q)}”.</strong><br>We carry thousands more items in the store. Call <a href="tel:+18122349092">(812) 234-9092</a> to check.</div>`;
    more.hidden = list.length <= state.shown;
    const cat = state.cat !== "all" && data.cats.find((c) => c.key === state.cat);
    note.innerHTML = state.q
      ? `${list.length} result${list.length === 1 ? "" : "s"} for “${esc(state.q)}”`
      : cat ? `${esc(cat.name)}. <a href="/shop/${cat.key}/">See all ${cat.count} on their own page →</a>` : "";
  }
  $("[data-chips]").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    $$(".chip").forEach((c) => c.setAttribute("aria-selected", c === b));
    state.cat = b.dataset.cat; state.shown = PAGE; renderGrid();
  });
  let t;
  $("[data-search]").addEventListener("input", (e) => {
    clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.shown = PAGE; renderGrid(); }, 120);
  });
  more.addEventListener("click", () => { state.shown += PAGE; renderGrid(); });
  renderGrid();
  }

  /* ---------- Brands A–Z (home page only) ---------- */
  if ($("[data-brands]")) {
  const brandsEl = $("[data-brands]"), brandToggle = $("[data-brands-toggle]");
  $("[data-brand-count]").textContent = data.brands.length;
  function renderBrands(q = "") {
    const list = data.brands.filter((b) => b.n.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => a.n.localeCompare(b.n, "en", { sensitivity: "base" }));
    const groups = {};
    list.forEach((b) => { const L = /[a-z]/i.test(b.n[0]) ? b.n[0].toUpperCase() : "#"; (groups[L] ||= []).push(b); });
    brandsEl.innerHTML = list.length ? Object.entries(groups).map(([L, bs]) =>
      `<div class="brands__letter"><h3>${L}</h3>${bs.map((b) => `<a href="/brands/${b.u}/">${esc(b.n)}</a>`).join("")}</div>`).join("")
      : `<p class="empty">No brand matches “${esc(q)}” online. Ask us, since we may have it in the store.</p>`;
  }
  brandToggle.addEventListener("click", () => {
    const collapsed = brandsEl.dataset.collapsed === "true";
    brandsEl.dataset.collapsed = !collapsed;
    brandToggle.textContent = collapsed ? "Show fewer" : "Show all brands";
  });
  $("[data-brand-search]").addEventListener("input", (e) => {
    const q = e.target.value.trim();
    if (q) { brandsEl.dataset.collapsed = "false"; brandToggle.hidden = true; } else { brandsEl.dataset.collapsed = "true"; brandToggle.hidden = false; brandToggle.textContent = "Show all brands"; }
    renderBrands(q);
  });
  renderBrands();
  }

  /* ---------- Department / brand product lists: search, filter, sort ---------- */
  $$("[data-list]").forEach((root) => {
    const grid = $("[data-list-grid]", root);
    if (!grid) return;
    const cards = $$(".card", grid), original = cards.slice();
    const note = $("[data-list-note]", root), empty = $("[data-list-empty]", root);
    const st = { q: "", sub: "", sort: "" };
    const apply = () => {
      const words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      cards.forEach((c) => {
        const ok = (!st.sub || c.dataset.sub === st.sub) && words.every((w) => c.dataset.name.includes(w));
        c.hidden = !ok; if (ok) shown++;
      });
      const sorted = st.sort === "low" ? cards.slice().sort((a, b) => a.dataset.price - b.dataset.price)
        : st.sort === "high" ? cards.slice().sort((a, b) => b.dataset.price - a.dataset.price)
        : st.sort === "az" ? cards.slice().sort((a, b) => a.dataset.name.localeCompare(b.dataset.name))
        : original;
      sorted.forEach((c) => grid.appendChild(c));
      if (note) note.textContent = `${shown} item${shown === 1 ? "" : "s"}${st.q ? ` matching “${st.q}”` : ""}`;
      if (empty) empty.hidden = shown > 0;
    };
    const search = $("[data-list-search]", root), sort = $("[data-list-sort]", root);
    let tm;
    if (search) search.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { st.q = search.value.trim(); apply(); }, 100); });
    if (sort) sort.addEventListener("change", () => { st.sort = sort.value; apply(); });
    root.addEventListener("click", (ev) => {
      const chip = ev.target.closest(".chip[data-filter]"); if (!chip) return;
      $$(".chip[data-filter]", root).forEach((c) => c.setAttribute("aria-selected", c === chip));
      st.sub = chip.dataset.filter; apply();
    });
  });

  /* ---------- Brand directory filter (/brands/) ---------- */
  const brandFilter = $("[data-brand-filter]");
  if (brandFilter) brandFilter.addEventListener("input", () => {
    const q = brandFilter.value.trim().toLowerCase();
    $$(".brands--page .brands__letter").forEach((g) => {
      let any = false;
      $$("a[data-brand]", g).forEach((a) => { const ok = a.dataset.brand.includes(q); a.hidden = !ok; any ||= ok; });
      g.hidden = !any;
    });
  });

  /* ---------- Product photo gallery ---------- */
  const galleryMain = $("[data-gallery-main]");
  if (galleryMain) $$("[data-gallery-thumb]").forEach((b) => b.addEventListener("click", () => {
    galleryMain.src = b.dataset.galleryThumb;
    $$("[data-gallery-thumb]").forEach((x) => x.toggleAttribute("aria-current", x === b));
  }));

  /* ---------- Reveal on scroll ---------- */
  const io = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 60}ms`;
    io ? io.observe(el) : el.classList.add("is-in");
  });

  $("[data-year]").textContent = new Date().getFullYear();
})();
