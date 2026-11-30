/* Troqueles deVes — comportamiento de la web. Sin dependencias, sin cookies, sin terceros. */
(function () {
  "use strict";
  var D = window.DATOS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function get(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, D);
  }
  var dir = D.direccion || {};
  var dirCompleta = (dir.linea1 || "") + ", " + (dir.cp || "") + " " + (dir.localidad || "") + " (" + (dir.provincia || "") + ")";
  var links = {
    fijo: "tel:" + ((D.telefonoFijo || {}).tel || ""),
    movil: "tel:" + ((D.movil || {}).tel || ""),
    wa: "https://wa.me/" + (D.whatsapp || "") + "?text=" + encodeURIComponent(D.mensajeWhatsApp || ""),
    mail: "mailto:" + (D.email || ""),
    osm: "https://www.openstreetmap.org/?mlat=" + dir.lat + "&mlon=" + dir.lon + "#map=17/" + dir.lat + "/" + dir.lon,
    gmaps: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dirCompleta)
  };

  /* ---- 1. Rellenar datos ---- */
  $$("[data-d]").forEach(function (el) {
    var v = el.getAttribute("data-d") === "direccionCompleta" ? dirCompleta : get(el.getAttribute("data-d"));
    if (v != null) el.textContent = Array.isArray(v) ? v.join(", ") : v;
  });
  $$("[data-link]").forEach(function (el) {
    var k = el.getAttribute("data-link");
    if (links[k]) el.setAttribute("href", links[k]);
    if (k === "wa" || k === "osm" || k === "gmaps") { el.setAttribute("rel", "noopener"); }
  });
  $$("[data-redes]").forEach(function (el) {
    if (!D.redes || !D.redes.length) { el.innerHTML = '<span class="pendiente">[COMPLETAR: redes sociales]</span>'; return; }
    el.innerHTML = D.redes.map(function (r) {
      return '<a href="' + encodeURI(r.url) + '" rel="noopener">' + r.nombre.replace(/[<>&]/g, "") + "</a>";
    }).join(" · ");
  });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  $$("[data-anios]").forEach(function (el) { el.textContent = new Date().getFullYear() - (D.fundacion || new Date().getFullYear()); });

  /* Marcar [COMPLETAR…] visualmente */
  (function () {
    var re = /\[COMPLETAR[^\]]*\]/g;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode.nodeName;
        if (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA" || n.parentNode.classList.contains("pendiente")) return NodeFilter.FILTER_REJECT;
        return re.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment(), s = t.nodeValue, last = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var sp = document.createElement("span"); sp.className = "pendiente"; sp.textContent = m[0]; frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(s.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  })();

  /* Datos estructurados (JSON-LD) generados desde datos.js */
  (function () {
    var ld = {
      "@context": "https://schema.org", "@type": "LocalBusiness",
      name: D.nombreComercial, legalName: D.razonSocial, taxID: D.cif, slogan: D.lema,
      description: "Fabricación de troqueles para cartonaje, embalajes, envases, etiquetas adhesivas, termoconformados, artes gráficas y prototipos en Ibi (Alicante). Corte de muestras con plotter.",
      telephone: (D.telefonoFijo || {}).tel, email: D.email, foundingDate: "2017-04-18",
      image: new URL("assets/img/og-image.jpg", location.href).href,
      address: { "@type": "PostalAddress", streetAddress: dir.linea1, postalCode: dir.cp, addressLocality: dir.localidad, addressRegion: dir.provincia, addressCountry: "ES" },
      geo: { "@type": "GeoCoordinates", latitude: dir.lat, longitude: dir.lon },
      areaServed: (D.zona || []).map(function (z) { return { "@type": "City", name: z }; }),
      contactPoint: [{ "@type": "ContactPoint", telephone: (D.movil || {}).tel, contactType: "sales", availableLanguage: ["es", "ca"] }]
    };
    if (D.urlWeb) { ld.url = D.urlWeb; }
    if (D.redes && D.redes.length) ld.sameAs = D.redes.map(function (r) { return r.url; });
    var s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  })();

  /* ---- 2. Tema claro/oscuro ---- */
  var root = document.documentElement;
  var themeBtn = $("#theme-toggle");
  function currentTheme() { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function syncBtn() {
    if (!themeBtn) return;
    var dark = currentTheme() === "dark";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    themeBtn.title = dark ? "Tema claro" : "Tema oscuro";
  }
  syncBtn();
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("tdv-tema", next); } catch (e) { }
    syncBtn();
  });
  try {
    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
        var saved = null; try { saved = localStorage.getItem("tdv-tema"); } catch (x) { }
        if (!saved) { root.setAttribute("data-theme", e.matches ? "dark" : "light"); syncBtn(); }
      });
    }
  } catch (e) { }

  /* ---- 3. Menú móvil y sección activa ---- */
  var burger = $("#burger"), nav = $("#nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o ? "true" : "false");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
  }
  if ("IntersectionObserver" in window) {
    var navLinks = $$('.nav a[href^="#"]');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("main section[id]").forEach(function (s) { io.observe(s); });
  }

  /* ---- 4. Galería ---- */
  var galEl = $("#galeria-lista"), filt = $("#filtros");
  if (galEl && filt) {
    fetch("assets/galeria/galeria.json").then(function (r) { return r.json(); }).then(function (g) {
      var cats = [{ id: "todos", nombre: "Todos" }].concat(g.categorias);
      var nombres = {}; g.categorias.forEach(function (c) { nombres[c.id] = c.nombre; });
      filt.innerHTML = "";
      cats.forEach(function (c, i) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = c.nombre;
        b.setAttribute("data-cat", c.id); b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        b.addEventListener("click", function () {
          $$("button", filt).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          $$("li", galEl).forEach(function (li) { li.hidden = !(c.id === "todos" || li.getAttribute("data-cat") === c.id); });
          var n = $$("li", galEl).filter(function (li) { return !li.hidden; }).length;
          var st = $("#gal-estado"); if (st) st.textContent = n + (n === 1 ? " proyecto mostrado" : " proyectos mostrados");
        });
        filt.appendChild(b);
      });
      galEl.innerHTML = "";
      g.items.forEach(function (it) {
        var li = document.createElement("li"); li.setAttribute("data-cat", it.categoria);
        var img = document.createElement("img"); img.src = it.archivo; img.alt = it.alt || it.titulo;
        img.loading = "lazy"; img.decoding = "async"; img.width = 400; img.height = 300;
        var cap = document.createElement("div"); cap.className = "cap";
        var b = document.createElement("b"); b.textContent = it.titulo;
        var sp = document.createElement("span"); sp.textContent = (nombres[it.categoria] || it.categoria) + (it.placeholder ? " · ilustración de ejemplo" : "");
        cap.appendChild(b); cap.appendChild(sp); li.appendChild(img); li.appendChild(cap); galEl.appendChild(li);
      });
    }).catch(function () {
      filt.innerHTML = ""; galEl.innerHTML = '<li style="padding:1rem">No se ha podido cargar la galería. Si abres la web desde un archivo local, usa un servidor (por ejemplo <code>python -m http.server</code>).</li>';
    });
  }

  /* ---- 5. Formulario de presupuesto (sin servidor) ---- */
  var form = $("#form-presupuesto");
  if (form) {
    var err = $("#form-err");
    function mensaje() {
      var f = form.elements, v = function (n) { return (f[n].value || "").trim() || "—"; };
      return [
        "Hola, quisiera pedir presupuesto (enviado desde la web de " + D.nombreComercial + ").",
        "",
        "Empresa: " + v("empresa"),
        "Persona de contacto: " + v("persona"),
        "Teléfono / correo de contacto: " + v("contacto"),
        "Tipo de troquel o muestra: " + v("tipo"),
        "Material: " + v("material"),
        "Medidas aproximadas: " + v("medidas"),
        "Cantidad: " + v("cantidad"),
        "Plazo deseado: " + v("plazo"),
        "Observaciones: " + v("notas")
      ].join("\n");
    }
    function valido() {
      var f = form.elements, falta = [];
      ["empresa", "persona", "tipo"].forEach(function (n) { if (!f[n].value.trim()) falta.push(f[n].labels[0].textContent.replace("*", "").trim()); });
      if (falta.length) {
        err.textContent = "Rellena al menos: " + falta.join(", ") + ".";
        form.elements[["empresa", "persona", "tipo"].filter(function (n) { return !f[n].value.trim(); })[0]].focus();
        return false;
      }
      err.textContent = ""; return true;
    }
    $("#enviar-wa").addEventListener("click", function () {
      if (!valido()) return;
      window.open("https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(mensaje()), "_blank", "noopener");
    });
    $("#enviar-mail").addEventListener("click", function () {
      if (!valido()) return;
      var asunto = "Solicitud de presupuesto — " + form.elements.empresa.value.trim();
      location.href = "mailto:" + D.email + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(mensaje());
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
  }

  /* ---- 6. Mapa OpenStreetMap: se carga solo si el visitante lo pide ---- */
  var mapBtn = $("#cargar-mapa");
  if (mapBtn) mapBtn.addEventListener("click", function () {
    var d = 0.004, bbox = [dir.lon - d * 1.6, dir.lat - d, dir.lon + d * 1.6, dir.lat + d].join(",");
    var ifr = document.createElement("iframe");
    ifr.src = "https://www.openstreetmap.org/export/embed.html?bbox=" + bbox + "&layer=mapnik&marker=" + dir.lat + "," + dir.lon;
    ifr.title = "Mapa de la ubicación de " + D.nombreComercial + " en OpenStreetMap"; ifr.loading = "lazy";
    ifr.referrerPolicy = "no-referrer";
    var ph = $("#map-ph"); ph.parentNode.replaceChild(ifr, ph);
  });
})();
