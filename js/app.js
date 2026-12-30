/* REENCONTRARSE: vistas, episodios, invitados, formularios y seguimiento.
   La configuración está en js/config.js. El movimiento, en js/main.js (plantilla Tolva). */
(function () {
  "use strict";

  const MARCAS = { youtube: "LINK YOUTUBE", spotify: "LINK SPOTIFY", igPodcast: "LINK INSTAGRAM PODCAST", comunidad: "LINK COMUNIDAD", contacto: "EMAIL CONTACTO" };
  const VISTAS = {
    inicio:     { t: "Reencontrarse | podcast", d: "Conversaciones para vivir más consciente: lo que comés, lo que hacés y lo que pensás. Con Pablo Martín." },
    partners:   { t: "Reencontrarse | podcast", d: "Tu marca, dentro de una conversación que la gente elige escuchar. Contanos de tu marca y te contactamos para charlar." },
    participar: { t: "Reencontrarse | podcast", d: "Buscamos personas con una historia real y algo serio para decir sobre cómo comemos, cómo nos movemos y cómo pensamos." }
  };
  const PILARES = { como: "Soy lo que como", hago: "Soy lo que hago", pienso: "Soy lo que pienso" };
  const TONO = { como: 30, hago: 8, pienso: 34 };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calmo) document.querySelectorAll(".hero-ep-vid").forEach(v => { v.removeAttribute("autoplay"); v.pause(); });   // queda la miniatura fija
  const refrescar = () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); };

  /* ---------- Seguimiento: GA4 y píxel de Meta ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  if (GA4_ID) {
    const s = document.createElement("script"); s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID; document.head.appendChild(s);
    gtag("js", new Date()); gtag("config", GA4_ID, { send_page_view: false });
  }
  if (META_PIXEL_ID) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", META_PIXEL_ID);
  }
  function track(ev, p = {}) {
    if (GA4_ID) gtag("event", ev, p);
    if (META_PIXEL_ID && window.fbq) {
      if (ev === "enviar_partner" || ev === "enviar_postulacion") fbq("track", "Lead", { content_name: ev });
      fbq("trackCustom", ev, p);
    }
  }

  /* ---------- UTM: se guardan al entrar y viajan con el formulario ---------- */
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  let UTM = {};
  try {
    UTM = JSON.parse(sessionStorage.getItem("utm") || "{}");
    const q = new URLSearchParams(location.search);
    UTM_KEYS.forEach(k => { if (q.get(k)) UTM[k] = q.get(k).slice(0, 120); });
    sessionStorage.setItem("utm", JSON.stringify(UTM));
  } catch (e) { /* sin almacenamiento: los UTM viajan vacíos */ }

  /* ---------- Links y marcadores de datos pendientes ---------- */
  function conectar(raiz = document) {
    $$("[data-link]:not([data-listo])", raiz).forEach(a => {
      a.dataset.listo = "1";
      const k = a.dataset.link, url = LINKS[k];
      if (url) {
        a.href = url + (a.dataset.asunto && /^mailto:/.test(url) ? (url.includes("?") ? "&" : "?") + "subject=" + encodeURIComponent(a.dataset.asunto) : "");
        if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
      } else {
        a.href = "#"; a.classList.add("pend");
        if ("soloIcono" in a.dataset) a.title = "[" + (MARCAS[k] || k) + "]";
        else a.insertAdjacentHTML("beforeend", ` <span class="mark">[${MARCAS[k] || k}]</span>`);
        a.addEventListener("click", e => e.preventDefault());
      }
      if (a.dataset.ev) a.addEventListener("click", () => track(a.dataset.ev, { ubicacion: a.closest("footer") ? "pie" : a.closest("section")?.className.split(" ")[0] || "barra" }));
    });
  }
  const qr = $("#qrBox");
  if (QR_COMUNIDAD) qr.innerHTML = `<img src="${esc(QR_COMUNIDAD)}" alt="Código QR para sumarte a la comunidad Reencontrarse" width="164" height="164" loading="lazy">`;

  /* ---------- Vistas con URL propia ---------- */
  let vistaActual = null;

  /* Pestañas ocultas: se habilitan al entrar con su clave y quedan abiertas hasta cerrar la pestaña del navegador */
  const hashDe = v => "#" + (CLAVES[v] || v);
  let abiertas = [];                                  // guarda claves, así una clave cambiada deja de valer
  try { abiertas = JSON.parse(sessionStorage.getItem("abiertas") || "[]"); } catch (e) { /* sin almacenamiento */ }
  const puedeVer = v => !CLAVES[v] || abiertas.includes(CLAVES[v]);
  function pintaNav() {
    $$("[data-privado]").forEach(el => {
      const v = el.dataset.privado, a = el.matches("a") ? el : $("a", el);
      el.hidden = !puedeVer(v);
      if (a.getAttribute("href") === "#" + v) a.setAttribute("href", hashDe(v));
    });
    const hayMas = Object.keys(VISTAS).some(v => v !== "inicio" && puedeVer(v));
    $(".header-tabs").hidden = $(".menu-btn").hidden = !hayMas;   // con una sola página no hace falta menú
  }
  function setMeta(sel, val) { const m = $(sel); if (m) m.setAttribute("content", val); }
  function ruta() {
    let v = location.hash.replace("#", "").split("?")[0];
    const conClave = Object.keys(CLAVES).find(k => CLAVES[k] && CLAVES[k] === v);
    if (conClave) {
      v = conClave;
      if (!puedeVer(v)) {
        abiertas.push(CLAVES[v]);
        try { sessionStorage.setItem("abiertas", JSON.stringify(abiertas)); } catch (e) { /* vale para esta carga */ }
        pintaNav();
      }
    }
    let destino = v && !VISTAS[v] ? document.getElementById(v) : null;   // ancla dentro de una vista
    if (destino) v = (destino.closest(".view") || { id: "v-" + (vistaActual || "inicio") }).id.replace("v-", "");
    if (!VISTAS[v]) v = "inicio";
    if (!puedeVer(v)) { v = "inicio"; destino = null; history.replaceState(null, "", "#inicio"); }
    const cambia = v !== vistaActual;
    if (cambia) {
      vistaActual = v;
      $$(".view").forEach(el => { el.hidden = el.id !== "v-" + v; });
      $$(".header-tabs a, .site-menu a").forEach(a => a.getAttribute("href") === hashDe(v) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      document.title = VISTAS[v].t;
      setMeta('meta[name="description"]', VISTAS[v].d);
      setMeta('meta[property="og:title"]', VISTAS[v].t);
      setMeta('meta[property="og:description"]', VISTAS[v].d);
      setMeta('meta[name="robots"]', CLAVES[v] ? "noindex, nofollow" : "index, follow");
      if (DOMINIO) $('link[rel="canonical"]').href = DOMINIO + "/" + (v === "inicio" || CLAVES[v] ? "" : "#" + v);
      if (GA4_ID) gtag("event", "page_view", { page_title: VISTAS[v].t, page_location: location.href });
      if (META_PIXEL_ID && window.fbq) fbq("track", "PageView");
      videoHero();
      videoBts();
      scrolly();
      refrescar();                 // ScrollTrigger recalcula con la vista nueva y después se sube
      window.scrollTo(0, 0);
      if (!destino) requestAnimationFrame(() => window.scrollTo(0, 0));
    }
    if (destino && destino.id !== "contacto") {
      destino.scrollIntoView({ behavior: cambia || calmo ? "auto" : "smooth" });
      if (destino.classList.contains("form-section")) setTimeout(() => $("input", destino)?.focus({ preventScroll: true }), 600);
    } else if (destino) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: calmo ? "auto" : "smooth" });
    } else if (!cambia) {
      window.scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" });
    }
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", ruta);

  /* ---------- Video del hero: carga diferida, respeta movimiento reducido ---------- */
  let pausado = false;   // arranca solo siempre; el botón de pausa queda a mano
  const hv = $("#heroVideo"), hb = $("#heroPause");
  function videoHero() {
    if (!hv.getAttribute("src")) return;
    if (vistaActual === "inicio" && !pausado) hv.play().catch(() => {}); else hv.pause();
  }

  /* ---------- Video "detrás de escena" de Partners: se carga recién al abrir esa vista ---------- */
  function videoBts() {
    const bv = $("#btsVideo"), bb = $("#btsPause");
    if (!bv) return;
    const quieto = bv.dataset.pausado === "1";
    bb.textContent = quieto ? "▶" : "❚❚"; bb.setAttribute("aria-pressed", quieto);
    bb.setAttribute("aria-label", quieto ? "Reproducir el video" : "Pausar el video");
    if (vistaActual === "partners" && !quieto) {
      bv.muted = true; bv.defaultMuted = true;           // sin audio: así los celulares lo dejan arrancar solo
      if (!bv.getAttribute("src")) bv.src = "assets/partners-bts.mp4";
      bv.play().catch(() => {});
    } else bv.pause();
  }
  /* Si el celular frenó el arranque automático (ahorro de batería), arranca con el primer toque.
     En iPhone solo cuentan como gesto el toque y el click, no el deslizar. */
  ["touchend", "click", "scroll"].forEach(ev => window.addEventListener(ev, () => {
    const bv = $("#btsVideo"); if (bv && bv.paused) videoBts();
  }, { passive: true }));

  /* Celular: al inclinar el teléfono el video se desplaza hacia ese lado.
     El video es más ancho que la pantalla; se mueve con transform (fluido también en Safari). */
  (function inclinar() {
    const bv = $("#btsVideo"), boton = $("#btsMover");
    if (!bv || !matchMedia("(max-width: 760px)").matches || !("DeviceOrientationEvent" in window)) return;
    let meta = 0, actual = 0, andando = false, recibe = false;
    const rango = () => Math.max(0, (bv.offsetWidth - bv.parentElement.offsetWidth) / 2);
    const paso = () => {
      actual += (meta - actual) * 0.1;
      bv.style.setProperty("--px", (-actual * rango()).toFixed(1) + "px");
      if (Math.abs(meta - actual) > 0.002) requestAnimationFrame(paso); else andando = false;
    };
    const giro = e => {
      if (e.gamma == null) return;
      recibe = true; if (boton) boton.hidden = true;
      if (vistaActual !== "partners") return;
      meta = Math.max(-1, Math.min(1, e.gamma / 22));   // inclinar a la derecha muestra el lado derecho
      if (!andando) { andando = true; requestAnimationFrame(paso); }
    };
    window.addEventListener("deviceorientation", giro);
    /* También se puede arrastrar el video con el dedo hacia los costados (no necesita permisos) */
    const zona = bv.closest(".page-hero"); let x0 = null, meta0 = 0;
    zona.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; meta0 = meta; }, { passive: true });
    zona.addEventListener("touchmove", e => {
      if (x0 === null || !rango()) return;
      meta = Math.max(-1, Math.min(1, meta0 - (e.touches[0].clientX - x0) / rango()));
      if (!andando) { andando = true; requestAnimationFrame(paso); }
    }, { passive: true });
    zona.addEventListener("touchend", () => { x0 = null; }, { passive: true });
    const DOE = window.DeviceOrientationEvent;
    if (typeof DOE.requestPermission === "function" && boton) {
      /* iPhone: el permiso de movimiento solo se puede pedir con un toque, así que se ofrece un botón */
      setTimeout(() => { if (!recibe) boton.hidden = false; }, 900);
      boton.addEventListener("click", () => {
        DOE.requestPermission().then(r => {
          boton.hidden = true;
          if (r !== "granted") return;
          window.removeEventListener("deviceorientation", giro);
          window.addEventListener("deviceorientation", giro);
        }).catch(() => { boton.hidden = true; });
        videoBts();
      });
    }
  })();

  $("#btsPause").addEventListener("click", () => {
    const bv = $("#btsVideo"), quieto = bv.dataset.pausado === "1";
    bv.dataset.pausado = quieto ? "0" : "1"; videoBts();
  });
  function pintaPausa() {
    hb.textContent = pausado ? "▶" : "❚❚"; hb.setAttribute("aria-pressed", pausado);
    hb.setAttribute("aria-label", pausado ? "Reproducir el video" : "Pausar el video");
  }
  pintaPausa();
  hb.addEventListener("click", () => {
    pausado = !pausado; pintaPausa();
    if (!pausado && !hv.getAttribute("src")) hv.src = "assets/hero-flor.mp4";
    videoHero();
  });
  /* Si el teléfono frenó el arranque automático (ahorro de batería), arranca con el primer toque o al deslizar */
  ["touchend", "click", "scroll"].forEach(ev => window.addEventListener(ev, () => {
    if (pausado || vistaActual !== "inicio") return;
    if (!hv.getAttribute("src")) hv.src = "assets/hero-flor.mp4";
    if (hv.paused) videoHero();
  }, { passive: true }));
  {
    const cargar = () => setTimeout(() => { hv.src = "assets/hero-flor.mp4"; videoHero(); }, 500);
    if (document.readyState === "complete") cargar(); else window.addEventListener("load", cargar);
  }

  /* ---------- Partners: recorrido sobre el episodio. Cada tramo de scroll es un capítulo; el video reproduce el tramo que le toca ---------- */
  function scrolly() {
    const sec = $("#audiencia"), v = $("#scrollyVideo");
    if (!sec || !v) return;
    if (scrolly.listo) { scrolly.medir(); return; }
    if (vistaActual !== "partners") return;
    scrolly.listo = true;
    const pin = $(".scrolly-pin", sec), barra = $(".scrolly-barra span", sec), caps = $$(".tour-cap", sec);
    /* dónde empieza cada tramo dentro del video, en segundos */
    const SEG = [0, 6, 11.5, 17.5, 23.5, 29.5, 35.5, 43.5, 49.5, 55.8];
    /* qué tramo del video acompaña a cada capítulo, y los pasos de scroll: los zócalos tienen uno cada uno */
    const TRAMO = [0, 1, 2, 3, 0, 4, 5, 6, 7, 8];
    const foto = $(".tour-foto", sec), lapiz = foto.getContext("2d"), cuenta = $("#tourN"), saltarBtn = $("#tourSaltar");
    if (saltarBtn) saltarBtn.addEventListener("click", () => window.scrollTo({ top: sec.getBoundingClientRect().bottom + scrollY - 40, behavior: "smooth" }));
    const PASOS = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2], [6, 0], [7, 0], [8, 0], [9, 0]];
    let cap = -1, cerca = false, pedido = false, andando = false;
    const contar = el => {
      const hasta = Number(el.dataset.hasta), dec = Number(el.dataset.dec || 0), t0 = performance.now(), dur = 1100;
      const txt = n => n.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      const paso = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = txt(hasta * e); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    };
    const tocar = () => {
      if (cerca && vistaActual === "partners" && v.getAttribute("src")) { v.muted = true; const p = v.play(); if (p) p.catch(() => {}); }
      else v.pause();
    };
    const saltar = () => { if (v.readyState >= 1 && cap >= 0) { try { v.currentTime = SEG[TRAMO[cap]] + 0.02; } catch (e) {} } };
    const poner = (i, sub) => {
      pin.dataset.sub = sub;
      if (i === cap) return;
      /* la escena que se va queda un instante encima: se aleja el zoom y se funde con la nueva */
      if (cap >= 0 && TRAMO[i] !== TRAMO[cap] && v.readyState >= 2) {
        try {
          const cs = getComputedStyle(v);
          lapiz.drawImage(v, 0, 0, foto.width, foto.height);
          foto.style.transition = "none"; foto.style.transform = cs.transform; foto.style.filter = cs.filter; foto.style.opacity = 1;
          foto.offsetWidth;
          foto.style.transition = "opacity 1.3s ease 0.25s, transform 1.5s cubic-bezier(.3,.6,.2,1), filter 1s";
          foto.style.transform = "none"; foto.style.filter = "none"; foto.style.opacity = 0;
        } catch (e) {}
      }
      cap = i; pin.dataset.cap = i; pin.dataset.tipo = i < 4 ? "dato" : "formato";
      caps.forEach((c, n) => c.classList.toggle("activa", n === i));
      $$(".tour-num", caps[i]).forEach(contar);
      saltar(); tocar();
    };
    /* el tramo se repite mientras el capítulo está en pantalla */
    const vigilar = () => {
      if (!cerca) { andando = false; return; }
      if (cap >= 0 && v.readyState >= 1 && !v.seeking && (v.currentTime >= SEG[TRAMO[cap] + 1] - 0.08 || v.currentTime < SEG[TRAMO[cap]] - 0.3)) saltar();
      requestAnimationFrame(vigilar);
    };
    v.addEventListener("ended", () => { saltar(); tocar(); });
    v.addEventListener("loadedmetadata", () => { saltar(); tocar(); });
    const cargar = () => {
      /* se baja entero: así el cambio de tramo es inmediato */
      fetch("assets/partners-recorrido.mp4").then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.load(); })
        .catch(() => { v.src = "assets/partners-recorrido.mp4"; v.load(); });
    };
    scrolly.medir = () => {
      if (vistaActual !== "partners") { v.pause(); return; }
      const r = sec.getBoundingClientRect(), largo = sec.offsetHeight - innerHeight;
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const k = Math.max(0, Math.min(1, -r.top / largo));
      barra.style.setProperty("--avance", k.toFixed(4));
      sec.classList.toggle("avanzo", k > 0.02);
      const nPaso = Math.min(PASOS.length - 1, Math.floor(k * PASOS.length)), paso = PASOS[nPaso];
      if (cuenta) cuenta.textContent = (nPaso + 1) + " de " + PASOS.length;
      poner(paso[0], paso[1]);
    };
    window.addEventListener("scroll", scrolly.medir, { passive: true });
    window.addEventListener("resize", scrolly.medir);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => {
        cerca = es[0].isIntersecting;
        if (cerca && !pedido) { pedido = true; cargar(); }
        tocar();
        if (cerca && !andando) { andando = true; requestAnimationFrame(vigilar); }
      }, { rootMargin: "60% 0px" }).observe(sec);
    } else { cerca = true; pedido = true; cargar(); andando = true; requestAnimationFrame(vigilar); }
    ["touchend", "click"].forEach(ev => window.addEventListener(ev, () => { if (v.paused) tocar(); }, { passive: true }));
    scrolly.medir();
  }

  /* ---------- Pie: telón fijo si entra en la pantalla; si no, pie común ---------- */
  (function () {
    const pie = $(".site-footer"); if (!pie) return;
    const medir = () => {
      const raiz = document.documentElement;
      raiz.classList.remove("pie-alto");
      raiz.classList.toggle("pie-alto", pie.scrollHeight > innerHeight + 2);
    };
    medir(); window.addEventListener("resize", medir); window.addEventListener("load", medir);
  })();

  /* ---------- Historias del catering: se abren en un celular, con sonido, y arrancan solo con play ---------- */
  (function () {
    const pop = $("#celPop"); if (!pop || !pop.showModal) return;
    const vid = $("video", pop);
    const abrir = () => { if (!vid.getAttribute("src")) vid.src = vid.dataset.src; pop.showModal(); vid.muted = false; const p = vid.play(); if (p) p.catch(() => {}); };
    [$("#verHistoria"), $(".tour-catering")].forEach(el => el && el.addEventListener("click", abrir));
    $("#celCerrar").addEventListener("click", () => pop.close());
    pop.addEventListener("click", e => { if (e.target === pop) pop.close(); });
    pop.addEventListener("close", () => vid.pause());
  })();

  /* ---------- Landing de un cliente: se abre en una ventana, sin salir de la página ---------- */
  (function () {
    const btn = $("#verLanding"), pop = $("#landingPop");
    if (!btn || !pop) return;
    const marco = $("iframe", pop);
    btn.addEventListener("click", () => {
      if (!pop.showModal) { window.open(btn.dataset.url, "_blank", "noopener"); return; }
      if (!marco.getAttribute("src")) marco.src = btn.dataset.url;
      pop.showModal();
    });
    $("#landingCerrar").addEventListener("click", () => pop.close());
    pop.addEventListener("click", e => { if (e.target === pop) pop.close(); });
  })();

  /* ---------- Números de Pablo: cuentan desde cero cuando entran en pantalla ---------- */
  if ("IntersectionObserver" in window) {
    const contar = lista => {
      const t0 = performance.now(), dur = 1800, ns = $$(".cuenta", lista);
      const paso = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);   // frena al llegar
        ns.forEach(n => { n.textContent = Math.round(Number(n.dataset.hasta) * e); });
        if (k < 1) requestAnimationFrame(paso);
      };
      ns.forEach(n => { n.textContent = "0"; });
      requestAnimationFrame(paso);
    };
    const ojo = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { ojo.unobserve(e.target); contar(e.target); }
    }), { threshold: 0.5 });
    $$(".stats").forEach(l => ojo.observe(l));
  }

  /* ---------- Episodios e invitados ---------- */
  let EPS = [], filtro = "todos";
  const ytId = u => (String(u || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1] || "";
  const inicial = n => esc(String(n).trim().split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase());
  const fechaTxt = f => { const d = new Date(f + "T12:00:00"); return isNaN(d) ? "" : d.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }); };
  const giro = t => `<svg class="spin-text" viewBox="0 0 100 100" aria-hidden="true"><text><textPath href="#circ">• ${t} • ${t}&nbsp;</textPath></text></svg>`;
  const foil = (ep, extra = "") => `<div class="foil-art${extra}" style="--foil-hue:${TONO[ep.pilar] || 26}" aria-hidden="true"><span class="foil-score">${inicial(ep.invitado)}</span></div>`;

  function tarjeta(ep) {
    const id = ytId(ep.youtube);
    const src = ep.miniatura || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "");
    const media = src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="600" height="800">` : foil(ep);
    const mas = ep.youtube
      ? `<a class="lot-more" href="${esc(ep.youtube)}" target="_blank" rel="noopener" data-ev="click_youtube" data-n="${esc(ep.numero)}" aria-label="Ver en YouTube el episodio ${esc(ep.numero)}, con ${esc(ep.invitado)}">${giro("VER EPISODIO")}</a>`
      : `<span class="lot-more" aria-hidden="true">${giro("PRÓXIMAMENTE")}</span>`;
    return `
      <article class="lot-card" data-pilar="${esc(ep.pilar)}">
        <div class="lot-media">${media}${mas}</div>
        <span class="lot-tag">${esc(PILARES[ep.pilar] || ep.pilar)}</span>
        <h3 class="lot-name">${esc(ep.pregunta)}</h3>
        <p class="lot-who"><b>${esc(ep.invitado)}</b> · Episodio ${esc(ep.numero)}${ep.fecha ? " · " + fechaTxt(ep.fecha) : ep.youtube ? "" : " · Próximamente"}${ep.spotify ? ` · <a href="${esc(ep.spotify)}" target="_blank" rel="noopener" data-ev="click_spotify" data-n="${esc(ep.numero)}">Spotify</a>` : ""}</p>
      </article>`;
  }
  function pintaEpisodios() {
    $("#epTrack").innerHTML = EPS.map(tarjeta).join("") +
      `<a class="lot-card lot-card--all" data-link="youtube" data-ev="click_youtube"><span>VER EL CANAL <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a>`;
    conectar($("#epTrack"));
  }
  function aplicaFiltro(f, bajar) {
    filtro = f;
    $$("#epTrack .lot-card[data-pilar]").forEach(c => { c.hidden = filtro !== "todos" && c.dataset.pilar !== filtro; });
    $$(".lots-filters .pill").forEach(c => {
      const on = c.dataset.filtro === filtro; c.setAttribute("aria-pressed", on); c.classList.toggle("pill--accent", on);
    });
    refrescar();
    if (bajar) $("#episodios").scrollIntoView({ behavior: calmo ? "auto" : "smooth" });
  }
  function pintaDestacado() {
    const pub = EPS.filter(e => ytId(e.youtube)).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || b.numero - a.numero);
    const ep = pub[0] || EPS[0]; if (!ep) { $("#destacado").hidden = true; return; }
    const id = ytId(ep.youtube);
    $("#featTitle").textContent = pub.length ? "El último episodio" : "El primer episodio, muy pronto";
    const src = ep.miniatura || (id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : "");
    const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="1280" height="720">` : foil(ep);
    $("#featMedia").innerHTML = id
      ? `<button class="thumb" type="button" data-yt="${id}" data-n="${esc(ep.numero)}" aria-label="Reproducir el episodio ${esc(ep.numero)}, con ${esc(ep.invitado)}">${img}<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span></button>`
      : `<div class="thumb">${img}</div>`;
    $("#featCopy").innerHTML = `
      <p class="section-label" style="margin-bottom:0">— ${esc(PILARES[ep.pilar] || "")} · Episodio ${esc(ep.numero)}</p>
      <p class="feat-q">${esc(ep.pregunta)}</p>
      <p class="feat-who"><b>${esc(ep.invitado)}</b> · ${esc(ep.profesion)}</p>
      ${ep.youtube
        ? `<a class="hero-mail hero-mail--gold" href="${esc(ep.youtube)}" target="_blank" rel="noopener" data-ev="click_youtube" data-n="${esc(ep.numero)}">Ver en YouTube</a>`
        : `<a class="hero-mail hero-mail--gold" data-link="youtube" data-ev="click_youtube">Suscribite para verlo primero</a>`}`;
    conectar($("#featCopy"));
  }
  function pintaInvitados(inv) {
    $("#guestTrack").innerHTML = inv.map((g, i) => `
      <li class="foil-card" style="--foil-hue:${12 + (i * 4) % 24}">
        <div class="foil-art${g.foto ? " has-photo" : ""}">${g.foto ? `<img src="${esc(g.foto)}" alt="${esc(g.nombre)}" loading="lazy" decoding="async" width="600" height="800">` : `<span class="foil-score" aria-hidden="true">${inicial(g.nombre)}</span>`}</div>
        <p><strong>${esc(g.nombre)}</strong>${esc(g.profesion)}${g.instagram ? `<br><a href="https://www.instagram.com/${encodeURIComponent(g.instagram)}/" target="_blank" rel="noopener" aria-label="Instagram de ${esc(g.nombre)}: arroba ${esc(g.instagram)}">@${esc(g.instagram)}</a>` : ""}</p>
      </li>`).join("");
  }
  function ldEpisodios() {
    const pub = EPS.filter(e => e.youtube);
    if (!pub.length) return;
    const s = document.createElement("script"); s.type = "application/ld+json";
    s.textContent = JSON.stringify(pub.map(e => ({
      "@context": "https://schema.org", "@type": "PodcastEpisode", "episodeNumber": e.numero,
      "name": e.pregunta, "description": `${e.invitado}, ${e.profesion}. ${PILARES[e.pilar] || ""}.`,
      "datePublished": e.fecha || undefined, "url": e.youtube,
      "partOfSeries": { "@type": "PodcastSeries", "name": "Reencontrarse", "url": DOMINIO || undefined }
    })));
    document.head.appendChild(s);
  }
  async function cargaDatos() {
    let d;
    try { const r = await fetch("episodios.json", { cache: "no-cache" }); if (!r.ok) throw 0; d = await r.json(); }
    catch (e) { try { d = JSON.parse($("#datos-respaldo").textContent); } catch (e2) { d = { episodios: [], invitados: [] }; } }
    EPS = (d.episodios || []).slice().sort((a, b) => a.numero - b.numero);
    pintaDestacado(); pintaEpisodios(); pintaInvitados(d.invitados || []); ldEpisodios();
  }
  document.addEventListener("click", e => {
    const f = e.target.closest("[data-filtro]");
    if (f) { aplicaFiltro(f.closest(".lots-filters") && f.dataset.filtro === filtro ? "todos" : f.dataset.filtro, !f.closest(".lots-filters")); return; }
    /* YouTube liviano: el reproductor carga recién al tocar */
    const t = e.target.closest("[data-yt]");
    if (t) {
      track("ver_episodio", { episodio: t.dataset.n });
      const fr = document.createElement("iframe");
      fr.src = `https://www.youtube-nocookie.com/embed/${t.dataset.yt}?autoplay=1&rel=0`;
      fr.title = t.getAttribute("aria-label").replace("Reproducir el", "Video del");
      fr.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"; fr.allowFullscreen = true;
      const d = document.createElement("div"); d.className = "thumb"; d.appendChild(fr); t.replaceWith(d); fr.focus(); return;
    }
    const a = e.target.closest("#epTrack a[data-n], #featCopy a[data-n]");
    if (a) track(a.dataset.ev, { episodio: a.dataset.n });
  });

  /* ---------- Formularios ---------- */
  $$("textarea[maxlength]").forEach(t => {
    const c = document.getElementById(t.getAttribute("aria-describedby"));
    t.addEventListener("input", () => { c.textContent = `${t.value.length} / ${t.maxLength}`; });
  });
  function errorDe(el, msg) {
    let p = el.parentElement.querySelector(".err");
    if (!p) { p = document.createElement("p"); p.className = "err"; p.id = el.id + "-err"; el.parentElement.appendChild(p); el.setAttribute("aria-describedby", [el.getAttribute("aria-describedby"), p.id].filter(Boolean).join(" ")); }
    p.textContent = msg; el.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function validar(form) {
    let primero = null;
    $$("input[required],select[required],textarea[required]", form).forEach(el => {
      if (el.type === "checkbox") return;
      let m = ""; const v = el.value.trim();
      if (!v) m = "Completá este campo.";
      else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) m = "Revisá el email.";
      else if (el.type === "tel" && v.replace(/\D/g, "").replace(/^0+/, "").length < 7) m = "Poné el número con código de área, sin el 0.";
      errorDe(el, m); if (m && !primero) primero = el;
    });
    $$("input[type=url]", form).forEach(el => { const v = el.value.trim(); const m = v && !/^https?:\/\/\S+\.\S+/.test(v) ? "Pegá el link completo, con https://" : ""; errorDe(el, m); if (m && !primero) primero = el; });
    $$("[data-group][data-required]", form).forEach(g => {
      const ok = $$("input", g).some(i => i.checked);
      $(`[data-err="${g.dataset.group}"]`, form).textContent = ok ? "" : "Elegí al menos una opción.";
      if (!ok && !primero) primero = $("input", g);
    });
    const ac = $('input[name="acepto"]', form);
    if (ac) { $('[data-err="acepto"]', form).textContent = ac.checked ? "" : "Necesitamos tu permiso para escribirte."; if (!ac.checked && !primero) primero = ac; }
    if (primero) primero.focus();
    return !primero;
  }
  /* Teléfono: selector de país con su código, para que el número llegue bien armado */
  const PAISES = [["Argentina", "54", "11 2345 6789"], ["Uruguay", "598", "94 123 456"], ["Chile", "56", "9 1234 5678"], ["Paraguay", "595", "981 123 456"],
    ["Bolivia", "591", "7 123 4567"], ["Brasil", "55", "11 91234 5678"], ["Perú", "51", "912 345 678"], ["Colombia", "57", "300 123 4567"],
    ["Ecuador", "593", "99 123 4567"], ["Venezuela", "58", "412 123 4567"], ["México", "52", "55 1234 5678"], ["España", "34", "612 345 678"],
    ["Estados Unidos", "1", "305 123 4567"], ["Otro país", "", "código de país y número"]];
  $$('input[type="tel"]').forEach(tel => {
    const fila = document.createElement("div"); fila.className = "tel-fila";
    const sel = document.createElement("select"); sel.name = "pais_codigo"; sel.setAttribute("aria-label", "País del número"); sel.autocomplete = "tel-country-code";
    PAISES.forEach(([pais, cod, ej]) => { const o = document.createElement("option"); o.value = cod; o.dataset.pais = pais; o.dataset.ej = ej; o.textContent = cod ? pais + " +" + cod : pais; sel.appendChild(o); });
    tel.parentElement.insertBefore(fila, tel); fila.appendChild(sel); fila.appendChild(tel);
    tel.inputMode = "tel"; tel.autocomplete = "tel-national";
    const ejemplo = () => { tel.placeholder = sel.options[sel.selectedIndex].dataset.ej; };
    sel.addEventListener("change", ejemplo); ejemplo();
    tel.addEventListener("input", () => { const limpio = tel.value.replace(/[^\d\s+-]/g, ""); if (limpio !== tel.value) tel.value = limpio; });
  });

  $$("form").forEach(form => {
    const inicio = Date.now();
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const msg = $(".fmsg", form), btn = $("button[type=submit]", form); msg.textContent = "";
      if (!validar(form)) return;
      const fd = new FormData(form), datos = {};
      for (const [k, v] of fd.entries()) datos[k] = datos[k] ? datos[k] + ", " + v : String(v).trim();
      /* el WhatsApp sale armado: +código de país y el número sin ceros ni signos */
      if (datos.whatsapp) {
        const cod = (datos.pais_codigo || "").replace(/\D/g, "");
        let num = datos.whatsapp.replace(/\D/g, "").replace(/^0+/, "");
        if (cod && num.startsWith(cod) && num.length > cod.length + 7) num = num.slice(cod.length);
        const sel = $("select[name=pais_codigo]", form);
        datos.pais = sel ? sel.options[sel.selectedIndex].dataset.pais : "";
        datos.whatsapp = (cod ? "+" + cod + " " : "+") + num;
      }
      delete datos.pais_codigo;
      const esBot = datos.empresa_web || Date.now() - inicio < 2500;   // campo trampa o envío instantáneo
      delete datos.empresa_web;
      Object.assign(datos, { formulario: form.dataset.endpoint.toLowerCase(), pagina: location.href }, Object.fromEntries(UTM_KEYS.map(k => [k, UTM[k] || ""])));
      const url = form.dataset.endpoint === "PARTNERS" ? ENDPOINT_PARTNERS : ENDPOINT_PARTICIPAR;
      const partes = form.dataset.ok.split(". "), seccion = form.closest(".form-section");
      const gracias = () => {
        form.outerHTML = `<div class="thanks" role="status" tabindex="-1"><h3>${esc(partes[0])}.</h3><p>${esc(partes.slice(1).join(". "))}</p></div>`;
        const t = $(".thanks", seccion); t.focus({ preventScroll: true }); t.scrollIntoView({ block: "center" }); refrescar();
      };
      if (esBot) return gracias();
      if (!url) { msg.innerHTML = `Falta conectar el formulario: completá <span class="mark">[ENDPOINT_${form.dataset.endpoint}]</span> en js/config.js.`; return; }
      btn.disabled = true; const txt = btn.textContent; btn.textContent = "Enviando…";
      try {
        // text/plain evita la consulta previa de CORS, que Apps Script no responde
        await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(datos) });
        track(form.dataset.ev, { pilar: datos.pilar || "", formatos: datos.formatos || "" });
        gracias();
      } catch (err) {
        btn.disabled = false; btn.textContent = txt;
        msg.textContent = "No pudimos enviar el formulario. Revisá tu conexión y probá de nuevo.";
      }
    });
  });

  /* ---------- Arranque: primero los datos, después el movimiento ---------- */
  conectar();
  pintaNav();
  cargaDatos().then(() => {
    ruta();
    if (window.initMotion) window.initMotion();
    const ancla = location.hash.slice(1);
    if (ancla && !VISTAS[ancla]) requestAnimationFrame(() => document.getElementById(ancla)?.scrollIntoView());
  });
})();
