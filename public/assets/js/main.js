/* AttendanceSystem.lk — site behaviour (no dependencies) */
(function () {
  // Replace with your real WhatsApp number (country code, no + or spaces)
  var WHATSAPP = "94772718001";

  var burger = document.querySelector(".burger");
  var menu = document.getElementById("menu");
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle("open", open);
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      var u = burger.querySelector("use"); if (u) u.setAttribute("href", open ? "#i-x" : "#i-menu");
    };
    burger.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  document.querySelectorAll(".has-dd > button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var li = btn.parentElement;
      var open = li.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll(".has-dd.open").forEach(function (li) {
      if (!li.contains(e.target)) { li.classList.remove("open"); li.firstElementChild.setAttribute("aria-expanded", "false"); }
    });
  });

  // Reveal on scroll
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -60px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add("in"); }); }

  // Year
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // WhatsApp links
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    var msg = a.getAttribute("data-wa") || "Hi, I'd like to know more about AttendanceSystem.lk";
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  });

  // Demo / quote form -> opens WhatsApp with the details (no backend needed).
  // Swap for your form endpoint (e.g. Formspree, your API) when ready.
  document.querySelectorAll("form[data-lead]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = new FormData(form), lines = ["New enquiry from AttendanceSystem.lk"];
      d.forEach(function (v, k) { if (v) lines.push(k + ": " + v); });
      window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
      var ok = form.querySelector(".form-ok");
      if (ok) ok.style.display = "block";
      form.reset();
    });
  });
})();

// Hero: live check-in log (decorative)
(function () {
  var list = document.querySelector("[data-punch]");
  if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var people = [["Dilani Jayasuriya","ok","On time"],["Mohamed Nazeer","ok","On time"],["Ruwan Bandara","ot","OT 2h"],["Sanduni Wickrama","late","Late 4m"],["Arjun Kumar","ok","On time"],["Ishara Gunasekara","ok","On time"],["Chamara Dissanayake","ot","OT 1.5h"]];
  var i = 0, t = 8 * 3600 + 31 * 60 + 42;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  setInterval(function () {
    if (document.hidden) return;
    t += 40 + Math.floor(Math.random() * 120);
    var p = people[i++ % people.length];
    var li = document.createElement("li");
    li.className = "new";
    li.innerHTML = "<time>" + pad(Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60) + ":" + pad(t % 60) + "</time><b>" + p[0] + "</b><em class=\"" + p[1] + "\">" + p[2] + "</em>";
    list.insertBefore(li, list.firstChild);
    if (list.children.length > 4) list.removeChild(list.lastChild);
  }, 2600);
})();

// Mobile app feel: hide the tab bar while scrolling down, show it on scroll up
(function () {
  var bar = document.querySelector(".tabbar");
  if (!bar) return;
  var last = window.scrollY, ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, nearEnd = window.innerHeight + y > document.documentElement.scrollHeight - 80;
      bar.classList.toggle("tab-hide", y > last + 4 && y > 200 && !nearEnd);
      if (y < last - 4 || nearEnd) bar.classList.remove("tab-hide");
      last = y; ticking = false;
    });
  }, { passive: true });
})();

// Installable app + offline support (only on https or localhost)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
}

// App mode on phones: tables become stacked cards (labels from the header row)
document.querySelectorAll(".table-wrap table").forEach(function (t) {
  var heads = t.querySelectorAll("thead th");
  if (heads.length < 3) return;
  t.closest(".table-wrap").classList.add("stacked");
  t.querySelectorAll("tbody tr").forEach(function (tr) {
    Array.prototype.forEach.call(tr.children, function (cell, i) {
      if (cell.tagName === "TD" && heads[i]) cell.setAttribute("data-label", heads[i].textContent.trim());
    });
  });
});

// App mode on phones: footer link groups collapse like an app settings list
document.querySelectorAll(".footer-grid > div:not(:first-child) > h3").forEach(function (h) {
  h.setAttribute("role", "button");
  h.setAttribute("tabindex", "0");
  h.setAttribute("aria-expanded", "false");
  var toggle = function () {
    var open = h.parentElement.classList.toggle("open");
    h.setAttribute("aria-expanded", open ? "true" : "false");
  };
  h.addEventListener("click", toggle);
  h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
});

// App screens on phones: greeting, back button and search
(function () {
  var g = document.querySelector("[data-greet]");
  if (g) { var h = new Date().getHours(); g.textContent = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }

  var brand = document.querySelector(".site-header .brand");
  var root = brand ? brand.getAttribute("href") : "/";
  var isHome = root === "./" || root === "/" && location.pathname === "/";
  if (!isHome) document.documentElement.classList.add("inner-page");
  var back = document.querySelector(".app-back");
  if (back) back.addEventListener("click", function (e) {
    if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); }
  });

  var form = document.querySelector(".app-search");
  if (!form) return;
  var input = form.querySelector("input"), list = form.querySelector(".app-results");
  var pages = [
    ["Fingerprint machine price list", "fingerprint-machine-sri-lanka/#price-list", "fingerprint machine price prices sri lanka biometric device buy cost"],
    ["Fingerprint machine buying guide", "fingerprint-machine-sri-lanka/#buying-guide", "buy guide choose fingerprint machine"],
    ["Face recognition attendance", "face-recognition-attendance-system-sri-lanka/", "face recognition touchless camera terminal"],
    ["Biometric attendance system", "biometric-attendance-system-sri-lanka/", "biometric palm card rfid compare fingerprint face"],
    ["Attendance management system", "attendance-management-system/", "attendance late overtime ot shift gps mobile app roster"],
    ["Payroll system", "payroll-system-sri-lanka/", "payroll salary payslip bank file epf etf apit"],
    ["HR system", "hr-system-sri-lanka/", "hr hris employee records leave self service"],
    ["Pricing & plans", "pricing/", "price pricing plan cost monthly lkr"],
    ["APIT tax calculation 2025/26", "guides/apit-tax-calculation-sri-lanka/", "apit tax paye income tax table salary"],
    ["EPF & ETF calculation", "guides/epf-etf-calculation-sri-lanka/", "epf etf provident trust fund 8% 12% 3%"],
    ["Gratuity calculation", "guides/gratuity-calculation-sri-lanka/", "gratuity terminal benefit resignation"],
    ["Leave entitlements", "guides/leave-entitlements-sri-lanka/", "leave annual casual maternity medical short leave holiday poya"],
    ["Industries", "industries/", "garment factory retail supermarket hotel restaurant hospital school construction office"],
    ["Request a free demo", "contact/", "demo contact quote quotation call whatsapp"]
  ];
  function render() {
    var q = input.value.trim().toLowerCase();
    if (!q) { list.hidden = true; list.innerHTML = ""; return; }
    var words = q.split(/\s+/);
    var hits = pages.filter(function (p) { var t = (p[0] + " " + p[2]).toLowerCase(); return words.every(function (w) { return t.indexOf(w) > -1; }); }).slice(0, 6);
    list.innerHTML = hits.length ? hits.map(function (p) { return '<li><a href="' + root + p[1] + '">' + p[0] + '</a></li>'; }).join("")
      : '<li class="none">No results. Try "fingerprint", "payroll" or "APIT".</li>';
    list.hidden = false;
  }
  input.addEventListener("input", render);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = list.querySelector("a");
    if (first) location.href = first.href;
  });
  document.addEventListener("click", function (e) { if (!form.contains(e.target)) list.hidden = true; });
})();
