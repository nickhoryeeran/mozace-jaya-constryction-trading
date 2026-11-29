(function () {
  "use strict";

  // ---- Mobile nav toggle ----
  var toggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("primary-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });

    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });
  }

  // ---- Footer year ----
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---- Quote form: validate, then open WhatsApp with a pre-filled message ----
  var form = document.getElementById("quote-form");
  if (!form) return;

  var WHATSAPP_NUMBER = "60174758161";

  var fields = [
    { id: "f-name", err: "err-name", label: "your name" },
    { id: "f-service", err: "err-service", label: "a service" },
    { id: "f-location", err: "err-location", label: "the project location" },
    { id: "f-message", err: "err-message", label: "a short project description" }
  ];

  function validate() {
    var valid = true;
    fields.forEach(function (f) {
      var el = document.getElementById(f.id);
      var errEl = document.getElementById(f.err);
      var value = el.value.trim();
      if (!value) {
        errEl.textContent = "Please enter " + f.label + ".";
        el.setAttribute("aria-invalid", "true");
        valid = false;
      } else {
        errEl.textContent = "";
        el.removeAttribute("aria-invalid");
      }
    });
    return valid;
  }

  fields.forEach(function (f) {
    var el = document.getElementById(f.id);
    el.addEventListener("blur", validate);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) {
      var firstInvalid = form.querySelector("[aria-invalid='true']");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    var name = document.getElementById("f-name").value.trim();
    var service = document.getElementById("f-service").value.trim();
    var location = document.getElementById("f-location").value.trim();
    var message = document.getElementById("f-message").value.trim();

    var text =
      "Hi Mozace Jaya, I'd like to request a quote.\n\n" +
      "Name: " + name + "\n" +
      "Service: " + service + "\n" +
      "Project location: " + location + "\n" +
      "Details: " + message;

    var url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
    window.open(url, "_blank", "noopener");
  });
})();
