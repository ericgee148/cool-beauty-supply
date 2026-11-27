/* Cool Beauty Supply — dev redesign */
(() => {
  const SHOP = "https://www.coolbeautysupply.org/";
  const data = window.CBS || { cats: [], products: [], brands: [] };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const media = (id, w, h, mode = "fit") => `https://static.wixstatic.com/media/${id}/v1/${mode}/w_${w},h_${h},q_85/file.webp`;

  document.documentElement.classList.remove("no-js");

  /* ---------- Marquees: duplicate content for a seamless loop ---------- */
  $$("[data-marquee]").forEach((t) => { t.innerHTML += t.innerHTML; });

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

  /* ---------- Hours & live open/closed (store is on Eastern time) ---------- */
  // [open, close] in minutes after midnight; index 0 = Sunday
  const HOURS = [[660, 1080], [570, 1200], [570, 1200], [570, 1200], [570, 1200], [570, 1200], [570, 1200]];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const fmt = (m) => {
    const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM", h12 = ((h + 11) % 12) + 1;
    return mm ? `${h12}:${String(mm).padStart(2, "0")} ${ap}` : `${h12} ${ap}`;
  };
  function storeNow() {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Indiana/Indianapolis", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { day, mins: (+get("hour") % 24) * 60 + +get("minute") };
  }
  function renderHours() {
    const { day, mins } = storeNow();
    const [o, c] = HOURS[day];
    let open = mins >= o && mins < c, text;
    if (open) text = c - mins <= 45 ? `Closing soon · ${fmt(c)}` : `Open now · until ${fmt(c)}`;
    else if (mins < o) text = `Closed · opens ${fmt(o)}`;
    else { const n = (day + 1) % 7; text = `Closed · opens ${n === 0 ? "Sun" : "tomorrow"} ${fmt(HOURS[n][0])}`; }
    $$("[data-status]").forEach((el) => {
      el.classList.toggle("is-open", open); el.classList.toggle("is-closed", !open);
      $("[data-status-text]", el).textContent = text;
    });
    const order = [1, 2, 3, 4, 5, 6, 0];
    $("[data-hours]").innerHTML = order.map((d) =>
      `<li class="${d === day ? "is-today" : ""}"><span>${DAYS[d]}${d === day ? " · Today" : ""}</span><span>${fmt(HOURS[d][0])} – ${fmt(HOURS[d][1])}</span></li>`).join("");
  }
  renderHours(); setInterval(renderHours, 60000);

  /* ---------- Categories (bento grid) ---------- */
  const FEATURE = { braid: "00df66_02ce340f355345eaa3c3fff05d2538d2~mv2.jpg" }; // model shot from the current homepage
  const order = ["braid", "products", "weave", "human", "crochet", "boho", "lashes", "clip-human", "clip-syn", "appliances", "tools", "bonnets", "durags", "mens", "kids"];
  const cats = order.map((k) => data.cats.find((c) => c.key === k)).filter(Boolean);
  const arrow = `<span class="cat__arrow" aria-hidden="true">→</span>`;
  $("[data-cats]").innerHTML = cats.map((c) => {
    const count = c.count ? `${c.count}${c.count >= 100 ? "+" : ""} ${c.unit || "items"}` : "Shop now";
    if (c.key === "products") {
      return `<a class="cat cat--type cat--wide reveal" href="${SHOP + c.url}">${arrow}
        <span class="cat__big">${c.count}</span><span class="cat__name">Hair care brands, A–Z</span>
        <span class="cat__count">Shampoo, edge control, gels, oils, color & more</span></a>`;
    }
    const feature = FEATURE[c.key];
    const cls = feature ? "cat cat--feature" : c.key === "lashes" ? "cat cat--wide" : "cat";
    const img = feature ? media(feature, 800, 800, "fill") : c.cover ? media(c.cover, 420, 420) : "";
    return `<a class="${cls} reveal" href="${SHOP + c.url}">${arrow}
      ${img ? `<img src="${img}" alt="" loading="lazy" decoding="async">` : ""}
      <span class="cat__name">${esc(c.name)}</span><span class="cat__count">${count}</span></a>`;
  }).join("");
  $("[data-footer-cats]").innerHTML = cats.map((c) => `<li><a href="${SHOP + c.url}">${esc(c.name)}</a></li>`).join("");

  /* ---------- Product browser ---------- */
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
      <a class="card" href="${SHOP}product-page/${p.u}" style="animation-delay:${Math.min(i % PAGE, 12) * 30}ms">
        <div class="card__img">${p.s ? "" : `<span class="card__tag">Sold out online</span>`}
          <img src="${media(p.i, 400, 400)}" alt="" loading="lazy" decoding="async" width="400" height="400"></div>
        <div class="card__body"><span class="card__name">${esc(p.n)}</span>
          <div class="card__foot"><span class="card__price">${esc(p.p)}</span><span class="card__buy">Buy <span aria-hidden="true">→</span></span></div></div>
      </a>`).join("")
      : `<div class="empty"><strong>Nothing online matches “${esc(state.q)}”.</strong><br>We carry thousands more items in the store. Call <a href="tel:+18122349092">(812) 234-9092</a> to check.</div>`;
    more.hidden = list.length <= state.shown;
    const cat = state.cat !== "all" && data.cats.find((c) => c.key === state.cat);
    note.innerHTML = state.q
      ? `${list.length} result${list.length === 1 ? "" : "s"} for “${esc(state.q)}”`
      : cat ? `A sample of ${esc(cat.name)}. <a href="${SHOP + cat.url}">See all${cat.count ? ` ${cat.count}` : ""} in the shop →</a>` : "";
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

  /* ---------- Brands A–Z ---------- */
  const brandsEl = $("[data-brands]"), brandToggle = $("[data-brands-toggle]");
  $("[data-brand-count]").textContent = data.brands.length;
  function renderBrands(q = "") {
    const list = data.brands.filter((b) => b.n.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => a.n.localeCompare(b.n, "en", { sensitivity: "base" }));
    const groups = {};
    list.forEach((b) => { const L = /[a-z]/i.test(b.n[0]) ? b.n[0].toUpperCase() : "#"; (groups[L] ||= []).push(b); });
    brandsEl.innerHTML = list.length ? Object.entries(groups).map(([L, bs]) =>
      `<div class="brands__letter"><h3>${L}</h3>${bs.map((b) => `<a href="${SHOP + b.u}">${esc(b.n)}</a>`).join("")}</div>`).join("")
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
