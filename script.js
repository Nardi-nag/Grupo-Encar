const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
const header = document.getElementById("site-header");
const scrollProgress = document.getElementById("scroll-progress");

menuButton?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
});

document.querySelectorAll(".nav a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

document.getElementById("contact-form")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const subject = encodeURIComponent(`Consulta web Grupo Encar — ${data.get("asunto")}`);
  const body = encodeURIComponent(
    `Nombre: ${data.get("nombre")}\nCorreo: ${data.get("email")}\nAsunto: ${data.get("asunto")}\n\nMensaje:\n${data.get("mensaje")}`
  );
  document.querySelector(".form-status").textContent = "Abriendo tu aplicación de correo…";
  window.location.href = `mailto:encarleon@gmail.com?subject=${subject}&body=${body}`;
});

/* ================================================================
   Efectos visuales globales: barra de scroll, header sticky,
   navegación activa, contadores y aparición progresiva (reveal)
   ================================================================ */
(function initVisualEffects() {
  const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]:not(.nav-cta)'));
  const observedSections = navLinks
    .map(a => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function updateScrollUI() {
    const scrollY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100));

    if (scrollProgress) scrollProgress.style.width = `${pct}%`;
    if (header) header.classList.toggle("scrolled", scrollY > 30);

    // Resaltar sección activa en el menú
    let currentId = "";
    const offset = scrollY + 180;
    for (const sec of observedSections) {
      if (sec.offsetTop <= offset) currentId = sec.id;
    }
    navLinks.forEach(a => {
      a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`);
    });
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  // Contadores animados del Hero
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-count]").forEach(el => {
    const target = Number(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || "";
    if (prefersReduced || target <= 0) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const duration = 900;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(eased * target)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  // Aparición progresiva al hacer scroll
  const revealObserver =
    !prefersReduced && "IntersectionObserver" in window
      ? new IntersectionObserver(
          entries => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                revealObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
        )
      : null;

  window.observeRevealElements = function observeRevealElements(root = document) {
    root.querySelectorAll(".reveal:not(.is-visible)").forEach(el => {
      if (revealObserver) revealObserver.observe(el);
      else el.classList.add("is-visible");
    });
  };

  window.observeRevealElements(document);
})();

/* ================================================================
   Catálogo interactivo de vehículos + Hero Showcase + Galería Modal
   ================================================================ */
(function initVehicleCatalog() {
  const grid = document.getElementById("catalog-grid");
  if (!grid) return;

  const searchInput = document.getElementById("catalog-search");
  const brandSelect = document.getElementById("filter-brand");
  const fuelSelect = document.getElementById("filter-fuel");
  const labelSelect = document.getElementById("filter-label");
  const sortSelect = document.getElementById("filter-sort");
  const resetButton = document.getElementById("filter-reset");
  const emptyBox = document.getElementById("catalog-empty");
  const emptyResetButton = document.getElementById("empty-reset");
  const countLabel = document.getElementById("catalog-count");
  const totalBadge = document.getElementById("catalog-total-badge");
  const navCarCount = document.getElementById("nav-car-count");

  // Hero showcase elements
  const heroBgImg = document.getElementById("hero-bg-img");
  const showcaseFrame = document.querySelector(".showcase-frame");
  const showcaseImg = document.getElementById("showcase-img");
  const showcaseTag = document.getElementById("showcase-tag");
  const showcasePrice = document.getElementById("showcase-price");
  const showcaseKicker = document.getElementById("showcase-kicker");
  const showcaseTitle = document.getElementById("showcase-title");
  const showcaseDots = document.getElementById("showcase-dots");
  const showcaseOpen = document.getElementById("showcase-open");
  const showcasePrev = document.getElementById("showcase-prev");
  const showcaseNext = document.getElementById("showcase-next");
  const showcaseTimerBar = document.getElementById("showcase-timer-bar");

  // Modal elements
  const modal = document.getElementById("vehicle-modal");
  const modalMainImg = document.getElementById("modal-main-img");
  const modalThumbs = document.getElementById("modal-thumbs");
  const galleryCounter = document.getElementById("gallery-counter");
  const galleryPrev = document.getElementById("gallery-prev");
  const galleryNext = document.getElementById("gallery-next");
  const modalEtiqueta = document.getElementById("modal-etiqueta");
  const modalKicker = document.getElementById("modal-kicker");
  const modalTitle = document.getElementById("modal-title");
  const modalPrices = document.getElementById("modal-prices");
  const modalSpecs = document.getElementById("modal-specs");
  const modalDesc = document.getElementById("modal-desc");
  const modalLocation = document.getElementById("modal-location");
  const modalMilanuncios = document.getElementById("modal-milanuncios");
  const modalInquire = document.getElementById("modal-inquire");

  let vehicles = [];
  let activeVehicle = null;
  let activePhotoIndex = 0;
  let lastTriggerEl = null;

  // Hero showcase state
  let featuredSlides = [];
  let showcaseIndex = 0;
  let showcaseInterval = null;
  let showcasePaused = false;

  const normalizeText = str =>
    String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const escapeHtml = str =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const formatNumber = num =>
    typeof num === "number" && !Number.isNaN(num)
      ? num.toLocaleString("es-ES")
      : "";

  const capitalize = str => {
    const s = String(str || "").trim();
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";
  };

  const photoPath = rel => `coches/${rel}`;

  function getLabelClass(etiqueta) {
    const e = String(etiqueta || "").toUpperCase();
    if (e === "C") return "badge-etiq-c";
    if (e === "B") return "badge-etiq-b";
    if (e === "ECO") return "badge-etiq-eco";
    if (e === "0") return "badge-etiq-0";
    return "";
  }

  /* ---- Hero Featured Car Showcase ---- */
  function restartShowcaseTimerBar() {
    if (!showcaseTimerBar) return;
    showcaseTimerBar.classList.remove("running");
    void showcaseTimerBar.offsetWidth;
    if (!showcasePaused && modal?.hidden) {
      showcaseTimerBar.classList.add("running");
    }
  }

  function renderShowcaseSlide(idx, animate = true) {
    if (!featuredSlides.length || !showcaseImg) return;
    const total = featuredSlides.length;
    showcaseIndex = ((idx % total) + total) % total;
    const slide = featuredSlides[showcaseIndex];
    const v = slide.vehicle;
    const imgSrc = photoPath(slide.photo);

    const applyContent = () => {
      showcaseImg.src = imgSrc;
      showcaseImg.alt = `${v.titulo} — Grupo Encar`;
      if (heroBgImg) heroBgImg.src = imgSrc;

      if (showcaseTag) {
        showcaseTag.textContent = v.distintivo_ambiental
          ? `DESTACADO · ETIQUETA ${v.distintivo_ambiental}`
          : "DESTACADO EN STOCK";
      }
      if (showcasePrice) {
        showcasePrice.textContent = v.precio_contado_texto || `${formatNumber(v.precio_contado)} €`;
      }
      if (showcaseKicker) {
        showcaseKicker.textContent = `${v.marca} · ${v.anio} · ${formatNumber(v.kilometros)} KM · ${String(v.combustible || "").toUpperCase()}`;
      }
      if (showcaseTitle) {
        showcaseTitle.textContent = v.titulo;
      }
      if (showcaseDots) {
        showcaseDots.querySelectorAll(".showcase-dot").forEach((dot, i) => {
          dot.classList.toggle("active", i === showcaseIndex);
          dot.setAttribute("aria-selected", i === showcaseIndex ? "true" : "false");
        });
      }
      showcaseImg.classList.remove("is-fading");
      heroBgImg?.classList.remove("is-fading");
    };

    if (animate) {
      showcaseImg.classList.add("is-fading");
      heroBgImg?.classList.add("is-fading");
      setTimeout(applyContent, 160);
    } else {
      applyContent();
    }

    restartShowcaseTimerBar();
  }

  function startShowcaseAutoplay() {
    clearInterval(showcaseInterval);
    if (featuredSlides.length <= 1) return;
    showcaseInterval = setInterval(() => {
      if (!showcasePaused && modal?.hidden) {
        renderShowcaseSlide(showcaseIndex + 1, true);
      }
    }, 5500);
  }

  function initHeroShowcase() {
    // 4 coches destacados con sus mejores fotos exteriores
    const preferred = [
      { id: "626370589", photoIdx: 1 }, // Hyundai i30 2019 rojo 3/4
      { id: "629360132", photoIdx: 1 }, // BMW Serie 3 Touring 3/4
      { id: "626370630", photoIdx: 1 }, // Mazda 3 blanco 3/4
      { id: "628249580", photoIdx: 0 }  // Ford EcoSport 2019 granate
    ];

    featuredSlides = preferred
      .map(item => {
        const v = vehicles.find(c => String(c.id) === item.id);
        if (!v || !v.fotos?.length) return null;
        return {
          vehicle: v,
          photo: v.fotos[item.photoIdx] || v.fotos[0]
        };
      })
      .filter(Boolean);

    if (!featuredSlides.length && vehicles.length) {
      featuredSlides = vehicles.slice(0, 4).map(v => ({ vehicle: v, photo: v.foto_principal }));
    }

    if (!featuredSlides.length) return;

    if (showcaseDots) {
      showcaseDots.innerHTML = featuredSlides
        .map(
          (s, i) =>
            `<button type="button" class="showcase-dot${i === 0 ? " active" : ""}" data-slide="${i}" role="tab" aria-selected="${i === 0 ? "true" : "false"}" aria-label="Ver ${escapeHtml(s.vehicle.titulo)}"></button>`
        )
        .join("");

      showcaseDots.addEventListener("click", e => {
        const dot = e.target.closest(".showcase-dot");
        if (!dot) return;
        renderShowcaseSlide(Number(dot.dataset.slide), true);
        startShowcaseAutoplay();
      });
    }

    showcasePrev?.addEventListener("click", () => {
      renderShowcaseSlide(showcaseIndex - 1, true);
      startShowcaseAutoplay();
    });

    showcaseNext?.addEventListener("click", () => {
      renderShowcaseSlide(showcaseIndex + 1, true);
      startShowcaseAutoplay();
    });

    showcaseOpen?.addEventListener("click", () => {
      const current = featuredSlides[showcaseIndex]?.vehicle;
      if (current) openVehicleModal(current.id, showcaseOpen);
    });

    showcaseFrame?.addEventListener("mouseenter", () => {
      showcasePaused = true;
      showcaseTimerBar?.classList.remove("running");
    });

    showcaseFrame?.addEventListener("mouseleave", () => {
      showcasePaused = false;
      restartShowcaseTimerBar();
    });

    renderShowcaseSlide(0, false);
    startShowcaseAutoplay();
  }

  /* ---- Filtros y render del catálogo ---- */
  function populateBrands(list) {
    const brands = Array.from(new Set(list.map(v => v.marca).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, "es")
    );
    brands.forEach(brand => {
      const opt = document.createElement("option");
      opt.value = brand;
      opt.textContent = brand;
      brandSelect.appendChild(opt);
    });
  }

  function hasActiveFilters() {
    return (
      searchInput.value.trim() !== "" ||
      brandSelect.value !== "all" ||
      fuelSelect.value !== "all" ||
      labelSelect.value !== "all" ||
      sortSelect.value !== "default"
    );
  }

  function getFilteredVehicles() {
    const query = normalizeText(searchInput.value.trim());
    const brand = brandSelect.value;
    const fuel = fuelSelect.value;
    const label = labelSelect.value;
    const sort = sortSelect.value;

    const filtered = vehicles.filter(v => {
      if (brand !== "all" && v.marca !== brand) return false;
      if (fuel !== "all" && v.combustible !== fuel) return false;
      if (label !== "all" && v.distintivo_ambiental !== label) return false;
      if (query) {
        const haystack = normalizeText(
          `${v.titulo} ${v.marca} ${v.modelo} ${v.combustible} ${v.anio} ${v.color} ${v.descripcion}`
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = filtered.slice();
    if (sort === "price-asc") sorted.sort((a, b) => (a.precio_contado ?? 0) - (b.precio_contado ?? 0));
    else if (sort === "price-desc") sorted.sort((a, b) => (b.precio_contado ?? 0) - (a.precio_contado ?? 0));
    else if (sort === "year-desc") sorted.sort((a, b) => (b.anio ?? 0) - (a.anio ?? 0));
    else if (sort === "km-asc") sorted.sort((a, b) => (a.kilometros ?? 0) - (b.kilometros ?? 0));
    else sorted.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

    return sorted;
  }

  function renderCards() {
    const list = getFilteredVehicles();
    resetButton.hidden = !hasActiveFilters();

    if (list.length === vehicles.length) {
      countLabel.textContent = `Mostrando los ${vehicles.length} vehículos disponibles`;
    } else {
      countLabel.textContent = `Mostrando ${list.length} de ${vehicles.length} vehículos`;
    }

    if (list.length === 0) {
      grid.innerHTML = "";
      emptyBox.hidden = false;
      return;
    }

    emptyBox.hidden = true;
    grid.innerHTML = list
      .map((v, idx) => {
        const mainImg = v.foto_principal ? photoPath(v.foto_principal) : "";
        const priceStr = v.precio_contado_texto || `${formatNumber(v.precio_contado)} €`;
        const kmStr = v.kilometros != null ? `${formatNumber(v.kilometros)} km` : (v.kilometros_texto || "—");
        const etiqClass = getLabelClass(v.distintivo_ambiental);
        const etiqHtml = v.distintivo_ambiental
          ? `<span class="car-badge ${etiqClass}" title="Distintivo ambiental ${escapeHtml(v.distintivo_ambiental)}">Etiqueta ${escapeHtml(v.distintivo_ambiental)}</span>`
          : "";
        const delayMs = (idx % 3) * 70;

        return `
          <article class="car-card reveal" style="transition-delay:${delayMs}ms" data-car-id="${escapeHtml(v.id)}" tabindex="0" role="button" aria-label="Ver ficha y fotos de ${escapeHtml(v.titulo)}">
            <div class="car-media">
              <img src="${escapeHtml(mainImg)}" alt="${escapeHtml(v.titulo)}" loading="lazy" decoding="async">
              <div class="car-media-top">
                ${etiqHtml}
                <span class="car-photos-pill">${v.total_fotos} fotos</span>
              </div>
              <div class="car-price-tag">
                <strong>${escapeHtml(priceStr)}</strong>
                <small>IVA incluido</small>
              </div>
            </div>
            <div class="car-body">
              <p class="car-kicker">${escapeHtml(v.marca)} · ${escapeHtml(v.anio)} · REF. ${escapeHtml(v.id)}</p>
              <h3 class="car-title">${escapeHtml(v.titulo)}</h3>
              <ul class="car-specs" aria-label="Especificaciones principales">
                <li><span>Año</span><strong>${escapeHtml(v.anio)}</strong></li>
                <li><span>Kilómetros</span><strong>${escapeHtml(kmStr)}</strong></li>
                <li><span>Combustible</span><strong>${escapeHtml(v.combustible)}</strong></li>
                <li><span>Potencia</span><strong>${escapeHtml(v.potencia_cv)} CV</strong></li>
              </ul>
              <div class="car-footer">
                <span class="car-warranty">${escapeHtml(v.garantia || "Garantía 12 meses")}</span>
                <span class="car-cta">Ver ficha y fotos <span>→</span></span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    if (typeof window.observeRevealElements === "function") {
      window.observeRevealElements(grid);
    }
  }

  function resetFilters() {
    searchInput.value = "";
    brandSelect.value = "all";
    fuelSelect.value = "all";
    labelSelect.value = "all";
    sortSelect.value = "default";
    renderCards();
  }

  /* ---- Modal con galería de fotos ---- */
  function renderModalPhoto(index, animate = true) {
    if (!activeVehicle || !activeVehicle.fotos?.length) return;
    const total = activeVehicle.fotos.length;
    activePhotoIndex = ((index % total) + total) % total;

    const src = photoPath(activeVehicle.fotos[activePhotoIndex]);
    const swap = () => {
      modalMainImg.src = src;
      modalMainImg.alt = `${activeVehicle.titulo} — Foto ${activePhotoIndex + 1} de ${total}`;
      modalMainImg.classList.remove("is-swapping");
    };

    if (animate) {
      modalMainImg.classList.add("is-swapping");
      setTimeout(swap, 100);
    } else {
      swap();
    }

    galleryCounter.textContent = `${activePhotoIndex + 1} / ${total}`;

    const thumbs = modalThumbs.querySelectorAll(".gallery-thumb");
    thumbs.forEach((btn, i) => {
      const isActive = i === activePhotoIndex;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-current", isActive ? "true" : "false");
      if (isActive) {
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  }

  function openVehicleModal(carId, triggerEl) {
    const v = vehicles.find(item => String(item.id) === String(carId));
    if (!v || !modal) return;

    activeVehicle = v;
    activePhotoIndex = 0;
    lastTriggerEl = triggerEl || document.activeElement;
    showcaseTimerBar?.classList.remove("running");

    modalKicker.textContent = `${v.marca} · REF. ${v.id}`;
    modalTitle.textContent = v.titulo;

    if (v.distintivo_ambiental) {
      modalEtiqueta.className = `gallery-badge ${getLabelClass(v.distintivo_ambiental)}`;
      modalEtiqueta.textContent = `Etiqueta ${v.distintivo_ambiental}`;
      modalEtiqueta.hidden = false;
    } else {
      modalEtiqueta.hidden = true;
    }

    const cashPrice = v.precio_contado_texto || `${formatNumber(v.precio_contado)} €`;
    let priceHtml = `
      <div class="price-box">
        <span>Precio al contado (IVA incluido)</span>
        <strong>${escapeHtml(cashPrice)}</strong>
      </div>
    `;
    if (v.precio_financiado_texto) {
      priceHtml += `
        <div class="price-box price-box-alt">
          <span>Precio financiado</span>
          <strong>${escapeHtml(v.precio_financiado_texto)}</strong>
        </div>
      `;
    }
    modalPrices.innerHTML = priceHtml;

    const specsList = [
      ["Año", v.anio],
      ["Kilómetros", v.kilometros != null ? `${formatNumber(v.kilometros)} km` : v.kilometros_texto],
      ["Combustible", v.combustible],
      ["Cambio", v.cambio],
      ["Potencia", v.potencia_texto || `${v.potencia_cv} CV`],
      ["Puertas", v.puertas ? `${v.puertas} puertas` : null],
      ["Color", capitalize(v.color)],
      ["Etiqueta ambiental", v.distintivo_ambiental ? `Distintivo ${v.distintivo_ambiental}` : null],
      ["Garantía", v.garantia],
      ["Ubicación", v.ubicacion]
    ].filter(([, val]) => val !== null && val !== undefined && val !== "");

    modalSpecs.innerHTML = specsList
      .map(([k, val]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(val)}</dd></div>`)
      .join("");

    modalDesc.textContent = v.descripcion || "Sin descripción adicional.";
    modalLocation.textContent = v.ubicacion || "León (León)";
    if (v.url_milanuncios) {
      modalMilanuncios.href = v.url_milanuncios;
      modalMilanuncios.hidden = false;
    } else {
      modalMilanuncios.hidden = true;
    }

    modalThumbs.innerHTML = (v.fotos || [])
      .map(
        (rel, idx) => `
          <button type="button" class="gallery-thumb${idx === 0 ? " active" : ""}" data-photo-idx="${idx}" aria-label="Ver foto ${idx + 1}">
            <img src="${escapeHtml(photoPath(rel))}" alt="Miniatura ${idx + 1}" loading="lazy" decoding="async">
          </button>
        `
      )
      .join("");

    renderModalPhoto(0, false);

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    modal.querySelector(".modal-close")?.focus();
  }

  function closeVehicleModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    activeVehicle = null;
    restartShowcaseTimerBar();
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  grid.addEventListener("click", event => {
    const card = event.target.closest(".car-card");
    if (!card) return;
    openVehicleModal(card.dataset.carId, card);
  });

  grid.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest(".car-card");
    if (!card) return;
    event.preventDefault();
    openVehicleModal(card.dataset.carId, card);
  });

  searchInput.addEventListener("input", renderCards);
  brandSelect.addEventListener("change", renderCards);
  fuelSelect.addEventListener("change", renderCards);
  labelSelect.addEventListener("change", renderCards);
  sortSelect.addEventListener("change", renderCards);
  resetButton.addEventListener("click", resetFilters);
  emptyResetButton.addEventListener("click", resetFilters);

  modal.addEventListener("click", event => {
    if (event.target.closest("[data-modal-close]")) {
      closeVehicleModal();
      return;
    }
    const thumb = event.target.closest(".gallery-thumb");
    if (thumb) {
      renderModalPhoto(Number(thumb.dataset.photoIdx), true);
    }
  });

  galleryPrev?.addEventListener("click", () => renderModalPhoto(activePhotoIndex - 1, true));
  galleryNext?.addEventListener("click", () => renderModalPhoto(activePhotoIndex + 1, true));

  let touchStartX = 0;
  const stage = modal.querySelector(".gallery-stage");
  stage?.addEventListener("touchstart", e => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  stage?.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) {
      renderModalPhoto(dx < 0 ? activePhotoIndex + 1 : activePhotoIndex - 1, true);
    }
  }, { passive: true });

  document.addEventListener("keydown", event => {
    if (!modal || modal.hidden) return;
    if (event.key === "Escape") closeVehicleModal();
    else if (event.key === "ArrowLeft") renderModalPhoto(activePhotoIndex - 1, true);
    else if (event.key === "ArrowRight") renderModalPhoto(activePhotoIndex + 1, true);
  });

  modalInquire?.addEventListener("click", () => {
    const v = activeVehicle;
    closeVehicleModal();
    if (!v) return;

    const form = document.getElementById("contact-form");
    const asunto = form?.querySelector('select[name="asunto"]');
    const mensaje = form?.querySelector('textarea[name="mensaje"]');
    const nombre = form?.querySelector('input[name="nombre"]');

    if (asunto) asunto.value = "Vehículos de ocasión";
    if (mensaje) {
      const price = v.precio_contado_texto || `${formatNumber(v.precio_contado)} €`;
      mensaje.value = `Hola, estoy interesado en el ${v.titulo} (${v.anio}, ${formatNumber(v.kilometros)} km, ${price}, Ref. ${v.id}). Me gustaría recibir más información o concertar una cita para verlo.`;
    }
    document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => nombre?.focus(), 450);
  });

  async function loadCatalog() {
    try {
      let data = window.GRUPO_ENCAR_CATALOGO;
      if (!data) {
        const res = await fetch("coches/coches.json");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
      }
      vehicles = Array.isArray(data?.coches) ? data.coches : [];
      if (totalBadge) totalBadge.textContent = `${vehicles.length} vehículos en stock`;
      if (navCarCount) navCarCount.textContent = String(vehicles.length);
      populateBrands(vehicles);
      initHeroShowcase();
      renderCards();
    } catch (err) {
      console.error("Error cargando el catálogo de coches:", err);
      countLabel.textContent = "No se pudo cargar el catálogo de vehículos.";
    }
  }

  loadCatalog();
})();
