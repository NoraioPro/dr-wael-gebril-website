/* Dr. Wael Gebril Clinic — site behaviour. Language-neutral: all copy comes from the HTML. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js");

  /* ---------- Header shadow on scroll ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile drawer ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var drawer = document.getElementById("drawer");

  function setDrawer(open) {
    if (!toggle || !drawer) return;
    toggle.setAttribute("aria-expanded", String(open));
    drawer.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }

  if (toggle && drawer) {
    toggle.addEventListener("click", function () {
      setDrawer(toggle.getAttribute("aria-expanded") !== "true");
    });
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer || e.target.closest("a")) setDrawer(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setDrawer(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 980px)").addEventListener("change", function (m) {
      if (m.matches) setDrawer(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el, i) {
      el.style.setProperty("--d", (i % 4) * 70 + "ms");
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  /* ---------- Highlight current section in the nav (home page) ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.main-nav a[href*="#"]'));
  if ("IntersectionObserver" in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) {
      var id = a.getAttribute("href").split("#")[1];
      var sec = id && document.getElementById(id);
      if (sec) map[id] = a;
    });
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            navLinks.forEach(function (a) {
              a.removeAttribute("aria-current");
            });
            map[en.target.id].setAttribute("aria-current", "true");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    Object.keys(map).forEach(function (id) {
      spy.observe(document.getElementById(id));
    });
  }

  /* ---------- Booking form: validates, then opens WhatsApp with the details ---------- */
  var form = document.getElementById("booking-form");
  if (!form) return;

  var dateInput = form.querySelector('input[type="date"]');
  if (dateInput) {
    var t = new Date();
    dateInput.min = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  }

  function toLatinDigits(s) {
    return s
      .replace(/[٠-٩]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[۰-۹]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06f0);
      });
  }

  function setError(field, msg) {
    var wrap = field.closest(".field");
    var err = wrap.querySelector(".field-error");
    if (msg) {
      wrap.classList.add("has-error");
      field.setAttribute("aria-invalid", "true");
      if (err) err.textContent = msg;
    } else {
      wrap.classList.remove("has-error");
      field.removeAttribute("aria-invalid");
      if (err) err.textContent = "";
    }
  }

  function validate(field) {
    var v = field.value.trim();
    if (field.required && !v) {
      setError(field, form.dataset.errRequired);
      return false;
    }
    if (field.type === "tel" && v) {
      var digits = toLatinDigits(v).replace(/[\s\-()+.]/g, "");
      if (!/^\d{8,15}$/.test(digits)) {
        setError(field, form.dataset.errPhone);
        return false;
      }
    }
    setError(field, "");
    return true;
  }

  form.querySelectorAll("input, select, textarea").forEach(function (f) {
    f.addEventListener("blur", function () {
      if (f.value.trim() || f.hasAttribute("aria-invalid")) validate(f);
    });
    f.addEventListener("input", function () {
      if (f.hasAttribute("aria-invalid")) validate(f);
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea"));
    var firstBad = null;
    fields.forEach(function (f) {
      if (!validate(f) && !firstBad) firstBad = f;
    });
    if (firstBad) {
      firstBad.focus();
      return;
    }

    var lines = [form.dataset.waIntro];
    fields.forEach(function (f) {
      var v = f.value.trim();
      if (!v) return;
      var label = form.querySelector('label[for="' + f.id + '"]');
      var name = label ? label.firstChild.textContent.trim() : f.name;
      if (f.tagName === "SELECT") v = f.options[f.selectedIndex].text;
      if (f.type === "tel") v = toLatinDigits(v);
      lines.push(name + ": " + v);
    });

    var url = "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(lines.join("\n"));
    var status = form.querySelector(".form-status");
    if (status) {
      status.hidden = false;
      status.focus();
    }
    window.open(url, "_blank", "noopener");
  });
})();
