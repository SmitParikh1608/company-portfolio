/* Makes the website work. You do not need to change this file. */
{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const isSet = (v) => Boolean(v) && !v.startsWith("[");

  /* 1. Put the company details on every page */
  $$("[data-company]").forEach((el) => {
    const key = el.dataset.company, value = COMPANY[key] || "";
    const href = key === "phone" ? "tel:" + value.replace(/[^+\d]/g, "") : key === "email" ? "mailto:" + value : "";
    if (href && isSet(value)) {
      const a = document.createElement("a");
      a.href = href; a.textContent = value; el.replaceChildren(a);
    } else el.textContent = value;
  });

  document.title = document.title.replace("Your Company", COMPANY.name);

  /* 2. Menu button on phones */
  const menu = $(".menu"), menuBtn = $(".menu-btn");
  const setMenu = (open) => { menu.classList.toggle("is-open", open); menuBtn.setAttribute("aria-expanded", open); };
  menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });

  /* 3. Enquiry form: opens WhatsApp or email with the message ready to send */
  $("#enquiry")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const note = $(".form-note"), value = (id) => document.getElementById(id).value.trim();
    const text = `New enquiry from the website\nName: ${value("f-name")}\nContact: ${value("f-reach")}\n\n${value("f-need")}`;
    const number = COMPANY.whatsapp.replace(/\D/g, "");
    const url = number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
      : isSet(COMPANY.email) ? `mailto:${COMPANY.email}?subject=${encodeURIComponent("Website enquiry")}&body=${encodeURIComponent(text)}` : "";
    if (!url) { note.textContent = "This form is not connected yet. Add your WhatsApp number or email in js/company.js."; return; }
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.textContent = number ? "open WhatsApp" : "open your email app";
    note.replaceChildren("Your message is ready. If nothing opened, ", a, " and press send.");
    a.click();
  });
}
