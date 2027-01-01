/* ==========================================================================
   Md Kawsar Ahmed Zihad — Portfolio Interactive Behavior & Animations
   ========================================================================== */

(function () {
  const themeToggle = document.getElementById("themeToggle");
  const floatingNav = document.getElementById("floatingNav");
  const mobileNavBtn = document.getElementById("mobileNavBtn");
  const toastEl = document.getElementById("toast");

  window.bindThemeToggle(themeToggle);

  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Mobile floating pill toggle
  mobileNavBtn?.addEventListener("click", () => {
    const opened = floatingNav?.classList.toggle("open");
    mobileNavBtn.setAttribute("aria-expanded", String(!!opened));
  });
  floatingNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      floatingNav.classList.remove("open");
      mobileNavBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // Navbar active section scrollspy
  const navSectionLinks = Array.from(document.querySelectorAll('.floating-nav a[href^="#"]'))
    .filter((a) => a.getAttribute("href") !== "#top");
  const navSections = navSectionLinks
    .map((a) => document.getElementById(a.hash.slice(1)))
    .filter(Boolean);

  const updateActiveNav = () => {
    const scrollPos = window.scrollY + 140;
    let currentId = "";
    navSections.forEach((sec) => {
      if (sec.offsetTop <= scrollPos) {
        currentId = sec.id;
      }
    });
    navSectionLinks.forEach((link) => {
      const target = (link.getAttribute("href") || "").slice(1);
      link.classList.toggle("active", Boolean(currentId) && target === currentId);
    });
  };
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  // Back to Top button (appears after scrolling past 1-2 sections)
  const backToTopBtn = document.getElementById("backToTop");
  const highlightsEl = document.getElementById("highlights");
  const toggleBackToTop = () => {
    if (!backToTopBtn) return;
    const threshold = highlightsEl ? highlightsEl.offsetTop - 120 : 900;
    const show = window.scrollY >= Math.max(threshold, 700);
    backToTopBtn.classList.toggle("visible", show);
  };
  window.addEventListener("scroll", toggleBackToTop, { passive: true });
  toggleBackToTop();

  backToTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });

  // Toast helper
  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  };

  // Copy buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy === 'email' ? contactEmailAddress() : btn.dataset.copy || '';
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied: ${value}`);
      } catch {
        showToast(value);
      }
    });
  });

  // Keep the same ID on retry if a saved submission loses its response.
  const contactForm = document.getElementById("contactForm");
  const contactEmailAddress = () => document.querySelector('.social-circle[href^="mailto:"]')?.getAttribute('href')?.slice(7) || '';
  let submissionId;
  contactForm?.addEventListener('input', () => {
    submissionId = undefined;
    contactForm.querySelector('.contact-status').textContent = '';
  });
  contactForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = contactForm.querySelector('button[type=submit]');
    if (button.disabled) return;
    const label = button.textContent;
    const status = contactForm.querySelector('.contact-status');
    const fields = contactForm.querySelectorAll('input,textarea');
    const data = Object.fromEntries(new FormData(contactForm));
    status.textContent = '';
    status.dataset.error = 'false';
    button.disabled = true;
    button.textContent = 'Sending…';
    fields.forEach(field => field.readOnly = true);
    try {
      submissionId ??= crypto.randomUUID();
      const res = await fetch(contactForm.action, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...data, requestId: submissionId}), signal: AbortSignal.timeout(30000),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        status.dataset.error = 'true';
        status.textContent = result.message || 'Could not send. Please try again.';
        return;
      }
      contactForm.reset();
      submissionId = undefined;
      status.textContent = 'Thanks! Your message is in my inbox.';
    } catch {
      status.dataset.error = 'true';
      status.textContent = 'Could not confirm delivery. Check your connection and try again.';
    } finally {
      fields.forEach(field => field.readOnly = false);
      button.textContent = label;
      button.disabled = false;
    }
  });

  // Repository Filtering
  const filterBtns = document.querySelectorAll(".filter-btn");
  const repoCards = document.querySelectorAll("#repoGrid .repo-card");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute('aria-pressed', String(b === btn));
      });
      btn.classList.add("active");
      const filter = btn.getAttribute("data-filter") || "all";
      repoCards.forEach((card) => {
        const cat = card.getAttribute("data-category");
        const show = filter === "all" || cat === filter;
        card.classList.toggle("hidden", !show);
        if (show) card.classList.add("visible");
      });
    });
  });

  // Project Galleries
  const galleries = JSON.parse(document.getElementById('top')?.dataset.galleries || 'null') ?? {
    terraignis: {
      title: "TerraIgnis — NASA Space Apps Challenge 2026",
      images: [
        { src: "./project/terraIgnish/all-screen.jpeg", alt: "TerraIgnis Multi-Screen Dashboard Overview" }
      ]
    },
    proctor: {
      title: "DIU Smart AI Proctor — UI & Chat Workflows",
      images: [
        { src: "./project/Diu Smart Ai Proctor/1751654420968.jpeg", alt: "DIU Smart Proctor Landing Page" },
        { src: "./project/Diu Smart Ai Proctor/1751654436569.jpeg", alt: "DIU Smart Proctor Screen 2" },
        { src: "./project/Diu Smart Ai Proctor/1751654444285.jpeg", alt: "DIU Smart Proctor Screen 3" },
        { src: "./project/Diu Smart Ai Proctor/1751654456265.jpeg", alt: "AI Proctor RAG Chat with Source Citations" },
        { src: "./project/Diu Smart Ai Proctor/1751654465180.jpeg", alt: "Start a New Chat Modal (English & Bangla / Voice & Text)" },
        { src: "./project/Diu Smart Ai Proctor/1751654475628.jpeg", alt: "DIU Smart Proctor Screen 6" },
        { src: "./project/Diu Smart Ai Proctor/1751654484413.jpeg", alt: "DIU Smart Proctor Screen 7" },
        { src: "./project/Diu Smart Ai Proctor/1751654492494.jpeg", alt: "DIU Smart Proctor Screen 8" }
      ]
    },
    transport: {
      title: "DIU Transport Management System — Portal & Admin",
      images: [
        { src: "./project/Transport Management System/1751652855917.jpeg", alt: "Admin Analytics Dashboard" },
        { src: "./project/Transport Management System/1751652882805.jpeg", alt: "Transport Portal Screen 2" },
        { src: "./project/Transport Management System/1751652912389.jpeg", alt: "Transport Portal Screen 3" },
        { src: "./project/Transport Management System/1751652944143.jpeg", alt: "Student Profile & Transaction History" },
        { src: "./project/Transport Management System/1751652972197.jpeg", alt: "Transport Portal Screen 5" },
        { src: "./project/Transport Management System/1751653012464.jpeg", alt: "Subscription Package Creation" },
        { src: "./project/Transport Management System/1751653032651.jpeg", alt: "Transport Portal Screen 7" },
        { src: "./project/Transport Management System/1751653058123.jpeg", alt: "Transport Portal Screen 8" },
        { src: "./project/Transport Management System/1751653076750.jpeg", alt: "Transport Portal Screen 9" },
        { src: "./project/Transport Management System/1751653093125.jpeg", alt: "Transport Portal Screen 10" },
        { src: "./project/Transport Management System/1751653108019.jpeg", alt: "Transport Portal Screen 11" }
      ]
    },
    aquarium: {
      title: "Smart Aquarium & Fish Farm Monitoring System — Hardware Prototype",
      images: [
        { src: "./project/Smart Aquarium Management System/1777209443857.jpeg", alt: "Water Level LCD Module & Controls" },
        { src: "./project/Smart Aquarium Management System/1777209444011.jpeg", alt: "Aquarium Prototype Hardware View 2" },
        { src: "./project/Smart Aquarium Management System/1777209444026.jpeg", alt: "Aquarium Prototype Hardware View 3" },
        { src: "./project/Smart Aquarium Management System/1777209444112.jpeg", alt: "Turbidity Sensor & Pump Wiring" },
        { src: "./project/Smart Aquarium Management System/1777209444285.jpeg", alt: "Live Tank & Sensor Integration Test" }
      ]
    }
  };

  // Modal Lightbox
  const modal = document.getElementById("galleryModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalCounter = document.getElementById("modalCounter");
  const modalImg = document.getElementById("modalImg");
  const modalThumbs = document.getElementById("modalThumbs");
  const modalPrev = document.getElementById("modalPrev");
  const modalNext = document.getElementById("modalNext");
  const modalClose = document.getElementById("modalClose");

  let activeImages = [];
  let activeIndex = 0;

  const renderSlide = () => {
    if (!activeImages.length || !modalImg) return;
    const item = activeImages[activeIndex];
    modalImg.classList.remove("fade-in");
    void modalImg.offsetWidth;
    modalImg.src = item.src;
    modalImg.alt = item.alt;
    modalImg.classList.add("fade-in");

    if (modalCounter) {
      modalCounter.textContent = `${activeIndex + 1} / ${activeImages.length}`;
      modalCounter.style.display = activeImages.length > 1 ? "inline-block" : "none";
    }

    const multi = activeImages.length > 1;
    modalPrev?.classList.toggle("hidden", !multi);
    modalNext?.classList.toggle("hidden", !multi);
    if (modalThumbs) {
      modalThumbs.style.display = multi ? "flex" : "none";
      modalThumbs.querySelectorAll(".modal-thumb-btn").forEach((btn, idx) => {
        btn.classList.toggle("active", idx === activeIndex);
      });
    }
  };

  const openModal = (title, images) => {
    activeImages = images;
    activeIndex = 0;
    if (modalTitle) modalTitle.textContent = title;

    if (modalThumbs) {
      modalThumbs.innerHTML = "";
      images.forEach((img, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "modal-thumb-btn";
        btn.setAttribute("aria-label", `View image ${idx + 1}`);
        const el = document.createElement("img");
        el.src = img.src;
        el.alt = img.alt;
        btn.appendChild(el);
        btn.addEventListener("click", () => {
          activeIndex = idx;
          renderSlide();
        });
        modalThumbs.appendChild(btn);
      });
    }

    renderSlide();
    modal?.classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    modal?.classList.remove("open");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".open-gallery-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-project");
      const g = key ? galleries[key] : null;
      if (g?.images.length) openModal(g.title, g.images);
    });
  });

  document.querySelectorAll(".open-cert-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-img");
      const title = btn.getAttribute("data-title") || "Certificate";
      if (src) openModal(title, [{ src, alt: title }]);
    });
  });

  modalPrev?.addEventListener("click", () => {
    activeIndex = (activeIndex - 1 + activeImages.length) % activeImages.length;
    renderSlide();
  });

  modalNext?.addEventListener("click", () => {
    activeIndex = (activeIndex + 1) % activeImages.length;
    renderSlide();
  });

  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (!modal?.classList.contains("open")) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft" && activeImages.length > 1) {
      activeIndex = (activeIndex - 1 + activeImages.length) % activeImages.length;
      renderSlide();
    }
    if (e.key === "ArrowRight" && activeImages.length > 1) {
      activeIndex = (activeIndex + 1) % activeImages.length;
      renderSlide();
    }
  });

  // Staggered Scroll-Reveal Observer
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        let batchIdx = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = Math.min(batchIdx * 55, 240);
            entry.target.style.transitionDelay = `${delay}ms`;
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
            batchIdx += 1;
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px 100px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }
})();
const portrait = document.querySelector('.hero-portrait');
const plane = portrait?.querySelector('.portrait-plane');
if (portrait && plane) {
  const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const reset = () => { plane.style.transform = ''; };
  portrait.onpointermove = event => {
    if (!motion.matches) return;
    const box = portrait.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - .5;
    const y = (event.clientY - box.top) / box.height - .5;
    plane.style.transform = `perspective(900px) rotateY(${14*x}deg) rotateX(${-10*y}deg)`;
  };
  portrait.onpointerleave = reset;
  motion.addEventListener('change', reset);
}