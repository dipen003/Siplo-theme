class ThemeSlider {
  constructor(element) {
    this.el = element;
    this.viewport = this.el.querySelector("[data-viewport]");
    this.track = this.el.querySelector("[data-track]");
    this.slides = Array.from(this.el.querySelectorAll("[data-slide]"));

    this.prevBtn = this.el.querySelector("[data-prev]");
    this.nextBtn = this.el.querySelector("[data-next]");
    this.dotsContainer = this.el.querySelector("[data-dots]");

    this.settings = this.getSettings();

    this.current = 0;
    this.slidesPerView = 1;
    this.maxIndex = 0;
    this.autoplayInterval = null;

    this.init();
  }

  getSettings() {
    return {
      slidesDesktop: parseInt(this.el.dataset.slidesDesktop) || 4,
      slidesTablet: parseInt(this.el.dataset.slidesTablet) || 2,
      slidesMobile: parseInt(this.el.dataset.slidesMobile) || 1,

      autoplayDesktop: this.el.dataset.autoplayDesktop === "true",
      autoplayTablet: this.el.dataset.autoplayTablet === "true",
      autoplayMobile: this.el.dataset.autoplayMobile === "true",

      showArrows: this.el.dataset.showArrows === "true",
      showDots: this.el.dataset.showDots === "true",

      autoplaySpeed: parseInt(this.el.dataset.autoplaySpeed) || 4000
    };
  }

  init() {
    this.applyClasses();
    this.applyVisibility();
    this.updateSlidesPerView();
    this.createDots();
    this.update(true);
    this.attachEvents();
    this.initAutoplay();
  }

  applyClasses() {
    this.el.classList.add(`slides-desktop-${this.settings.slidesDesktop}`);
    this.el.classList.add(`slides-tablet-${this.settings.slidesTablet}`);
    this.el.classList.add(`slides-mobile-${this.settings.slidesMobile}`);
  }

  applyVisibility() {
    if (!this.settings.showArrows) {
      this.prevBtn?.remove();
      this.nextBtn?.remove();
    }
    if (!this.settings.showDots) {
      this.dotsContainer?.remove();
    }
  }

  getDevice() {
    const width = window.innerWidth;
    if (width < 768) return "mobile";
    if (width < 1024) return "tablet";
    return "desktop";
  }

  updateSlidesPerView() {
    const device = this.getDevice();

    if (device === "mobile") this.slidesPerView = this.settings.slidesMobile;
    else if (device === "tablet") this.slidesPerView = this.settings.slidesTablet;
    else this.slidesPerView = this.settings.slidesDesktop;

    this.maxIndex = Math.max(
      0,
      this.slides.length - this.slidesPerView
    );

    if (this.current > this.maxIndex) {
      this.current = this.maxIndex;
    }
  }

  slideWidth() {
    return this.viewport.offsetWidth / this.slidesPerView;
  }

  update(skipAnimation = false) {
    const translate = -this.current * this.slideWidth();

    this.track.style.transition = skipAnimation
      ? "none"
      : "transform 0.6s cubic-bezier(0.22,1,0.36,1)";

    this.track.style.transform =
      `translate3d(${translate}px,0,0)`;

    this.updateArrows();
    this.updateDots();
  }

  updateArrows() {
    if (!this.settings.showArrows) return;
    if (this.prevBtn) this.prevBtn.disabled = this.current === 0;
    if (this.nextBtn) this.nextBtn.disabled = this.current === this.maxIndex;
  }

  createDots() {
    if (!this.settings.showDots || !this.dotsContainer) return;

    this.dotsContainer.innerHTML = "";

    for (let i = 0; i <= this.maxIndex; i++) {
      const dot = document.createElement("button");
      dot.type = "button";

      dot.addEventListener("click", () => {
        this.current = i;
        this.update();
      });

      this.dotsContainer.appendChild(dot);
    }
  }

  updateDots() {
    if (!this.settings.showDots || !this.dotsContainer) return;

    Array.from(this.dotsContainer.children).forEach((dot, i) => {
      dot.classList.toggle("active", i === this.current);
    });
  }

  next() {
    if (this.current < this.maxIndex) {
      this.current++;
      this.update();
    }
  }

  prev() {
    if (this.current > 0) {
      this.current--;
      this.update();
    }
  }

  initDrag() {
    let startX = 0;
    let currentTranslate = 0;
    let baseTranslate = 0;
    let isDragging = false;

    const setTranslate = (value) => {
      this.track.style.transform = `translate3d(${value}px,0,0)`;
    };

    const pointerDown = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;

      isDragging = true;
      startX = e.clientX;

      baseTranslate = -this.current * this.slideWidth();
      currentTranslate = baseTranslate;

      this.track.style.transition = "none";
      clearInterval(this.autoplayInterval);
    };

    const pointerMove = (e) => {
      if (!isDragging) return;

      let diff = e.clientX - startX;

      const maxMove = this.slideWidth();
      if (diff > maxMove) diff = maxMove;
      if (diff < -maxMove) diff = -maxMove;

      currentTranslate = baseTranslate + diff;

      const maxIndexTranslate = -this.maxIndex * this.slideWidth();

      if (currentTranslate > 0) {
        currentTranslate *= 0.3;
      }

      if (currentTranslate < maxIndexTranslate) {
        currentTranslate =
          maxIndexTranslate +
          (currentTranslate - maxIndexTranslate) * 0.3;
      }

      setTranslate(currentTranslate);
    };

    const pointerUp = () => {
      if (!isDragging) return;
      isDragging = false;

      const movedBy = currentTranslate - baseTranslate;
      const threshold = this.slideWidth() * 0.25;

      if (movedBy < -threshold && this.current < this.maxIndex) {
        this.current++;
      } else if (movedBy > threshold && this.current > 0) {
        this.current--;
      }

      this.update();

      if (this.isAutoplayEnabled()) {
        this.initAutoplay();
      }
    };

    this.viewport.addEventListener("pointerdown", pointerDown);
    this.viewport.addEventListener("pointermove", pointerMove);
    this.viewport.addEventListener("pointerup", pointerUp);
    this.viewport.addEventListener("pointercancel", pointerUp);
    this.viewport.addEventListener("pointerleave", pointerUp);
  }

  isAutoplayEnabled() {
    const device = this.getDevice();
    if (device === "mobile") return this.settings.autoplayMobile;
    if (device === "tablet") return this.settings.autoplayTablet;
    return this.settings.autoplayDesktop;
  }

  initAutoplay() {
    if (!this.isAutoplayEnabled()) return;

    clearInterval(this.autoplayInterval);

    this.autoplayInterval = setInterval(() => {
      if (this.current < this.maxIndex) this.next();
      else {
        this.current = 0;
        this.update();
      }
    }, this.settings.autoplaySpeed);

    this.el.addEventListener("mouseenter", () => {
      clearInterval(this.autoplayInterval);
    });

    this.el.addEventListener("mouseleave", () => {
      this.initAutoplay();
    });
  }

  attachEvents() {
    this.prevBtn?.addEventListener("click", () => this.prev());
    this.nextBtn?.addEventListener("click", () => this.next());

    window.addEventListener("resize", () => {
      this.updateSlidesPerView();
      this.createDots();
      this.update(true);
    });

    this.initDrag();
  }
}

function initThemeSliders() {
  document.querySelectorAll("[data-slider]").forEach((el) => {
    if (!el.sliderInstance) {
      el.sliderInstance = new ThemeSlider(el);
    }
  });
}

document.addEventListener("DOMContentLoaded", initThemeSliders);
document.addEventListener("shopify:section:load", initThemeSliders);