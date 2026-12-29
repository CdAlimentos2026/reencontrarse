/* REENCONTRARSE: sistema de movimiento de la plantilla Tolva (GSAP + ScrollTrigger).
   Cambios sobre el original: la coreografía corre desde window.initMotion(), que app.js
   llama después de dibujar episodios e invitados; y las secciones repetidas en las tres
   vistas (servicios, filas, títulos) se animan una por una. */
(function () {
  "use strict";

  /* Reencontrarse: el movimiento corre siempre, también con "Reducir movimiento" activado en el teléfono
     (pedido expreso: sin esto no arrancaban los videos ni el carrusel). Los videos tienen botón de pausa. */
  var prefersReduced = false;

  /* ---------- Footer reveal: measure fixed footer height ---------- */
  var footer = document.querySelector(".site-footer");
  function setFooterHeight() {
    if (!footer) return;
    document.documentElement.style.setProperty("--footer-h", footer.offsetHeight + "px");
  }
  setFooterHeight();
  if ("ResizeObserver" in window && footer) {
    new ResizeObserver(setFooterHeight).observe(footer);
  } else {
    window.addEventListener("resize", setFooterHeight);
  }

  /* ---------- Overlay menu ---------- */
  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("site-menu");
  if (menuBtn && menu) {
    function closeMenu() {
      menu.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    }
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      if (open) {
        closeMenu();
      } else {
        menu.hidden = false;
        menuBtn.setAttribute("aria-expanded", "true");
        var first = menu.querySelector("a");
        if (first) first.focus();
      }
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  /* ---------- Partners: read-more toggles ---------- */
  document.querySelectorAll("button.partner-more").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var detail = btn.parentElement.querySelector(".partner-detail");
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      btn.textContent = open ? "+ Ver más" : "− Cerrar";
      if (detail) detail.hidden = open;
    });
  });

  /* ---------- Services: active state, por sección ---------- */
  var serviceGroups = Array.prototype.slice.call(document.querySelectorAll(".services")).map(function (sec) {
    var items = Array.prototype.slice.call(sec.querySelectorAll(".service"));
    var imgs = Array.prototype.slice.call(sec.querySelectorAll(".services-media img"));
    return {
      items: items,
      activate: function (i) {
        items.forEach(function (s, j) { s.classList.toggle("is-active", i === j); });
        imgs.forEach(function (img) { img.classList.toggle("is-active", Number(img.dataset.service) === i); });
      }
    };
  });

  /* ---------- Reviews: duplicate row for seamless CSS marquee ---------- */
  var reviewsRow = document.querySelector(".reviews-row");
  if (reviewsRow && !prefersReduced) {
    reviewsRow.innerHTML += reviewsRow.innerHTML;
    reviewsRow.querySelectorAll(".review-card").forEach(function (card, i, all) {
      if (i >= all.length / 2) card.setAttribute("aria-hidden", "true");
    });
  }

  /* ---------- GSAP choreography (skipped for reduced motion) ---------- */
  window.initMotion = function () {
  if (prefersReduced || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    document.documentElement.classList.add("no-motion");
    // Fallback: observe services with IntersectionObserver so media still swaps.
    if ("IntersectionObserver" in window) {
      serviceGroups.forEach(function (g) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) g.activate(g.items.indexOf(entry.target));
          });
        }, { rootMargin: "-45% 0% -45% 0%" });
        g.items.forEach(function (s) { io.observe(s); });
      });
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ----- Hero: load-in ----- */
  var heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
  heroTl
    .from(".hero-media", { scale: 1.08, opacity: 0, duration: 1.4 })
    .from(".hero-line", { yPercent: 110, duration: 1, ease: "power4.out" }, 0.25)
    .from(".hero-sub, .hero-lead, .hero-socials, .hero-cta", { opacity: 0, y: 20, stagger: 0.08, duration: 0.7 }, 0.7)
    .from(".site-header", { opacity: 0, y: -16, duration: 0.6 }, 0.8);

  /* ----- Hero: scroll-out (media grows, title drifts) ----- */
  gsap.to(".hero-media", {
    scale: 1.06,
    yPercent: 4,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
  });
  gsap.to(".hero-title", {
    yPercent: -40,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
  });

  /* ----- Image marquee: rows drift opposite ways, ghost slides ----- */
  document.querySelectorAll(".marquee-row").forEach(function (row) {
    /* Reencontrarse: cada fila pasa con su foto del medio por el centro de la pantalla
       (en la primera fila es La Rosa) y las dos filas se cruzan en sentidos opuestos.
       En celular recorren más distancia, así se mueven más rápido. Nunca queda hueco a los costados. */
    var dir = Number(row.dataset.dir) || 1;
    var medio = row.children[Math.floor(row.children.length / 2)];
    var centro = function () { return window.innerWidth / 2 - (medio.offsetLeft + medio.offsetWidth / 2); };
    var tramo = function () { return window.innerWidth < 761 ? 480 : Math.min(420, window.innerWidth * 0.3); };
    gsap.fromTo(row,
      { x: function () { return centro() - dir * tramo() / 2; } },
      {
        x: function () { return centro() + dir * tramo() / 2; },
        ease: "none",
        scrollTrigger: { trigger: ".marquee", start: "top bottom", end: "bottom top", scrub: 0.5, invalidateOnRefresh: true }
      });
  });
  gsap.fromTo(".marquee-ghost",
    { xPercent: -58 },
    {
      xPercent: -42,
      ease: "none",
      scrollTrigger: { trigger: ".marquee", start: "top bottom", end: "bottom top", scrub: 1 }
    });

  /* ----- About: staggered reveal (una por sección) ----- */
  document.querySelectorAll(".about").forEach(function (sec) {
    gsap.from(sec.children, {
      opacity: 0, y: 60, stagger: 0.12, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: sec, start: "top 72%" }
    });
  });

  /* ----- Current lots: pinned horizontal 3D coverflow ----- */
  var lotsPin = document.querySelector(".lots-pin");
  var lotsTrack = document.querySelector(".lots-track");
  if (lotsPin && lotsTrack) {
    var cards = Array.prototype.slice.call(lotsTrack.querySelectorAll(".lot-card"));

    function coverflow() {
      var centerX = window.innerWidth / 2;
      var nearest = null;
      var nearestDist = Infinity;
      cards.forEach(function (card) {
        var r = card.getBoundingClientRect();
        var cardCenter = r.left + r.width / 2;
        var dist = (cardCenter - centerX) / window.innerWidth; // -0.5 .. 0.5
        var clamped = Math.max(-1, Math.min(1, dist * 2));
        gsap.set(card, {
          rotateY: clamped * -28,
          scale: 1 - Math.abs(clamped) * 0.14,
          z: -Math.abs(clamped) * 120,
          transformPerspective: 1400
        });
        var abs = Math.abs(cardCenter - centerX);
        if (abs < nearestDist) { nearestDist = abs; nearest = card; }
      });
      cards.forEach(function (c) { c.classList.toggle("is-center", c === nearest); });
    }

    var lotsScrollLen = function () { return lotsTrack.scrollWidth - window.innerWidth; };

    gsap.to(lotsTrack, {
      x: function () { return -lotsScrollLen(); },
      ease: "none",
      scrollTrigger: {
        trigger: lotsPin,
        start: "top top",
        end: function () { return "+=" + (lotsScrollLen() + window.innerHeight * 0.5); },
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: coverflow,
        onRefresh: coverflow
      }
    });
    coverflow();
  }

  /* ----- Services: list drives sticky media ----- */
  serviceGroups.forEach(function (g) {
    g.items.forEach(function (service, i) {
      ScrollTrigger.create({
        trigger: service, start: "top 55%", end: "bottom 55%",
        onEnter: function () { g.activate(i); },
        onEnterBack: function () { g.activate(i); }
      });
      gsap.from(service, {
        opacity: 0, y: 40, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: service, start: "top 85%" }
      });
    });
  });

  /* ----- Cupping: pinned horizontal scrub ----- */
  var cupPin = document.querySelector(".cupping-pin");
  var cupTrack = document.querySelector(".cupping-track");
  if (cupPin && cupTrack) {
    var cupLen = function () { return cupTrack.scrollWidth - window.innerWidth; };
    gsap.to(cupTrack, {
      x: function () { return -cupLen(); },
      ease: "none",
      scrollTrigger: {
        trigger: cupPin,
        start: "top top",
        end: function () { return "+=" + (cupLen() + window.innerHeight * 0.4); },
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true
      }
    });
    gsap.from(".cupping .foil-card", {
      opacity: 0,
      y: 60,
      stagger: 0.08,
      duration: 0.8,
      scrollTrigger: { trigger: ".cupping", start: "top 70%" }
    });
  }

  /* ----- Filas, grillas y pastillas: aparición por sección ----- */
  document.querySelectorAll(".partners").forEach(function (sec) {
    gsap.from(sec.querySelectorAll(".partner"), {
      opacity: 0, y: 40, stagger: 0.1, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: sec, start: "top 75%" }
    });
  });
  document.querySelectorAll(".cards-grid, .foil-grid").forEach(function (grid) {
    gsap.from(grid.children, {
      opacity: 0, y: 60, stagger: 0.08, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: grid, start: "top 80%" }
    });
  });
  document.querySelectorAll(".about-pills").forEach(function (list) {
    gsap.from(list.children, {
      opacity: 0, y: 26, scale: 0.92, stagger: 0.05, duration: 0.6, ease: "back.out(1.4)",
      scrollTrigger: { trigger: list, start: "top 85%" }
    });
  });
  gsap.from(".page-hero > *", { opacity: 0, y: 40, stagger: 0.1, duration: 0.9, ease: "power3.out" });

  /* ----- Section titles: shared reveal ----- */
  document.querySelectorAll(".lots-title, .cupping-title, .reviews-title, .form-section .about-title").forEach(function (el) {
    gsap.from(el, {
      opacity: 0, y: 50, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  /* ----- Footer: title scales up as the dark page lifts away ----- */
  gsap.from(".footer-title span", {
    scale: 0.85,
    opacity: 0.3,
    ease: "none",
    scrollTrigger: {
      trigger: ".site-main",
      start: "bottom 90%",
      end: "bottom 35%",
      scrub: true
    }
  });

  /* Recalculate pins after images load (lazy images change track width) */
  if (document.readyState === "complete") ScrollTrigger.refresh();
  else window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  };
})();
