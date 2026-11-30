/* Troqueles deVes — comportamiento de la web. Sin dependencias, sin cookies, sin terceros.
   Se usa en index.html y en las páginas legales: cada bloque comprueba que sus elementos existen. */
(function () {
  "use strict";

  var D = window.DATOS || {};
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var media = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  var reduceMotion = media("(prefers-reduced-motion: reduce)");

  /* Escucha cambios de un media query (Safari < 14 solo tiene addListener). */
  function onMediaChange(mq, fn) {
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  function storage(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { /* almacenamiento bloqueado: se ignora */ }
    return null;
  }
  function get(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, D);
  }

  /* ---- 1. Rellenar datos desde datos.js ---- */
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
  var externos = { wa: 1, osm: 1, gmaps: 1 };

  $$("[data-d]").forEach(function (el) {
    var k = el.getAttribute("data-d");
    var v = k === "direccionCompleta" ? dirCompleta : get(k);
    if (v != null) el.textContent = Array.isArray(v) ? v.join(", ") : v;
  });
  $$("[data-link]").forEach(function (el) {
    var k = el.getAttribute("data-link");
    if (links[k]) el.setAttribute("href", links[k]);
    if (externos[k]) el.setAttribute("rel", "noopener");
  });
  $$("[data-redes]").forEach(function (el) {
    el.textContent = "";
    if (!D.redes || !D.redes.length) {
      var p = document.createElement("span"); p.className = "pendiente"; p.textContent = "[COMPLETAR: redes sociales]";
      el.appendChild(p);
      return;
    }
    D.redes.forEach(function (r, i) {
      if (i) el.appendChild(document.createTextNode(" · "));
      var a = document.createElement("a");
      a.href = r.url; a.rel = "noopener"; a.textContent = r.nombre;
      el.appendChild(a);
    });
  });
  var hoy = new Date().getFullYear();
  $$("[data-year]").forEach(function (el) { el.textContent = hoy; });
  $$("[data-anios]").forEach(function (el) { el.textContent = hoy - (D.fundacion || hoy); });

  /* Resaltar los [COMPLETAR…] pendientes. Ojo: el filtro usa una expresión SIN /g,
     porque test() con /g guarda lastIndex entre llamadas y se saltaba nodos. */
  (function () {
    var hay = /\[COMPLETAR[^\]]*\]/;
    var todos = /\[COMPLETAR[^\]]*\]/g;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (/^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.nodeName) || (p.classList && p.classList.contains("pendiente"))) return NodeFilter.FILTER_REJECT;
        return hay.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment(), s = t.nodeValue, last = 0, m;
      todos.lastIndex = 0;
      while ((m = todos.exec(s))) {
        frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var sp = document.createElement("span"); sp.className = "pendiente"; sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(s.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  })();

  /* Datos estructurados (JSON-LD), solo en la portada */
  if ($("#inicio")) {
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
    if (D.urlWeb) ld.url = D.urlWeb;
    if (D.redes && D.redes.length) ld.sameAs = D.redes.map(function (r) { return r.url; });
    var s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  }

  /* ---- 2. Tema claro/oscuro ---- */
  var themeBtn = $("#theme-toggle");
  function isDark() { return root.getAttribute("data-theme") === "dark"; }
  function syncThemeBtn() {
    if (!themeBtn) return;
    var dark = isDark();
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeBtn.setAttribute("aria-label", dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    themeBtn.title = dark ? "Tema claro" : "Tema oscuro";
  }
  syncThemeBtn();
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    storage("tdv-tema", next);
    syncThemeBtn();
  });
  onMediaChange(media("(prefers-color-scheme: dark)"), function (e) {
    if (!storage("tdv-tema")) { root.setAttribute("data-theme", e.matches ? "dark" : "light"); syncThemeBtn(); }
  });

  /* ---- 3. Cabecera: menú móvil, sombra al hacer scroll y sección activa ---- */
  var burger = $("#burger"), nav = $("#nav");
  if (burger && nav) {
    var setMenu = function (open, devolverFoco) {
      nav.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      if (!open && devolverFoco) burger.focus();
    };
    burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setMenu(false, true);
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
    });
  }

  var header = $(".site-header"), toTop = $("#to-top");
  // Botón «volver arriba»: sube al principio y deja el foco en el logo (para quien navega con teclado)
  if (toTop) toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    var logo = $(".site-header .logo"); if (logo) logo.focus({ preventScroll: true });
  });
  if (header) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
        if (toTop) toTop.classList.toggle("show", window.scrollY > 600);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var hasIO = "IntersectionObserver" in window;
  if (hasIO && nav) {
    var navLinks = $$('a[href^="#"]', nav);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("main section[id]").forEach(function (sec) { io.observe(sec); });
  }

  /* ---- 4. Animación del troquel: botón de pausa + pausa automática fuera de pantalla ---- */
  var dieFig = $("#die-fig"), dieBtn = $("#die-toggle");
  if (dieFig && dieBtn) {
    dieBtn.addEventListener("click", function () {
      var paused = !dieFig.classList.contains("is-paused");
      dieFig.classList.toggle("is-paused", paused);
      dieBtn.setAttribute("aria-pressed", String(paused));
      dieBtn.setAttribute("aria-label", paused ? "Reanudar la animación" : "Pausar la animación");
    });
    if (hasIO) {
      new IntersectionObserver(function (es) {
        dieFig.classList.toggle("is-off", !es[0].isIntersecting);
      }).observe(dieFig);
    }
  }

  /* ---- 4b. Plano interactivo: cada línea de la sección A–A resalta su línea del plano y su cuchilla o regla ---- */
  var dieSvg = $(".die");
  if (dieSvg) {
    var tip = $(".hl-tip", dieSvg), tipT = tip && $("text", tip), activa = null;
    var marcar = function (l, texto) {
      if (l === activa) return;
      activa = l;
      dieSvg.classList.toggle("hl-on", !!l);
      $$("[data-l]", dieSvg).forEach(function (el) {
        if (!el.classList.contains("hit")) el.classList.toggle("on", el.getAttribute("data-l") === l);
      });
      if (tip) { tip.classList.toggle("on", !!l); if (l) tipT.textContent = texto; }
    };
    $$(".hit", dieSvg).forEach(function (h) {
      var ir = function () { marcar(h.getAttribute("data-l"), h.getAttribute("data-t")); };
      h.addEventListener("pointerenter", ir);
      h.addEventListener("pointerdown", function (e) {           // en pantallas táctiles: tocar enciende / apaga
        if (e.pointerType !== "mouse") { e.preventDefault(); if (activa === h.getAttribute("data-l")) marcar(null); else ir(); }
      });
    });
    dieSvg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") marcar(null); });
  }

  /* ---- 4c. Cifras de «Nosotros»: cuentan desde 0 al aparecer ---- */
  var cifras = $$(".fact [data-anios], .fact [data-count]");
  if (cifras.length && hasIO && !reduceMotion.matches) {
    cifras.forEach(function (el) { el.setAttribute("data-fin", el.textContent); el.textContent = "0"; });
    var cuentaIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cuentaIO.unobserve(e.target);
        var el = e.target, fin = parseInt(el.getAttribute("data-fin"), 10) || 0, t0 = null, dur = 1100;
        var paso = function (t) {
          if (t0 === null) t0 = t;
          var k = Math.min(1, (t - t0) / dur), suave = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(fin * suave);
          if (k < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      });
    }, { threshold: 0.6 });
    cifras.forEach(function (el) { cuentaIO.observe(el); });
  }

  /* ---- 5. Aparición suave al hacer scroll ---- */
  var revealIO = null;
  if (hasIO && !reduceMotion.matches) {
    revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px 15% 0px" });   // se activa antes de entrar en pantalla: nunca se ven tarjetas a medio aparecer
  }
  function reveal(els) {
    if (!revealIO) return;
    els.forEach(function (el, i) {
      el.classList.add("rv");
      el.style.setProperty("--rv-d", (i % 4) * 0.05 + "s");   // pequeño escalonado entre hermanos
      revealIO.observe(el);
    });
  }
  [".sec-head", ".strip li", ".zona > div", ".card", ".panel", ".about > div:first-child", ".val", ".ccard", ".form", ".mapbox"]
    .forEach(function (sel) { reveal($$(sel)); });

  /* ---- 6. Galería ---- */
  var galEl = $("#galeria-lista"), filt = $("#filtros"), galEstado = $("#gal-estado");
  if (galEl && filt) {
    fetch("assets/galeria/galeria.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (g) {
        var nombres = {};
        g.categorias.forEach(function (c) { nombres[c.id] = c.nombre; });
        filt.textContent = "";
        [{ id: "todos", nombre: "Todos" }].concat(g.categorias).forEach(function (c, i) {
          var b = document.createElement("button");
          b.type = "button"; b.textContent = c.nombre;
          b.setAttribute("data-cat", c.id);
          b.setAttribute("aria-pressed", String(i === 0));
          filt.appendChild(b);
        });
        filt.addEventListener("click", function (e) {
          var b = e.target.closest("button"); if (!b) return;
          var cat = b.getAttribute("data-cat"), n = 0;
          $$("button", filt).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          $$("li", galEl).forEach(function (li) {
            var ver = cat === "todos" || li.getAttribute("data-cat") === cat;
            li.hidden = !ver;
            if (ver) n++;
          });
          if (galEstado) galEstado.textContent = n + (n === 1 ? " proyecto mostrado" : " proyectos mostrados");
        });

        galEl.textContent = "";
        g.items.forEach(function (it, i) {
          var li = document.createElement("li"); li.setAttribute("data-cat", it.categoria);
          var btn = document.createElement("button"); btn.type = "button"; btn.className = "gal-open";
          btn.setAttribute("data-i", i);
          btn.setAttribute("aria-haspopup", "dialog");
          var img = document.createElement("img");
          img.src = it.archivo; img.alt = it.alt || it.titulo;
          img.loading = "lazy"; img.decoding = "async"; img.width = 400; img.height = 300;
          var cap = document.createElement("span"); cap.className = "cap";
          var b = document.createElement("b"); b.textContent = it.titulo;
          var sp = document.createElement("span");
          sp.textContent = (nombres[it.categoria] || it.categoria) + (it.placeholder ? " · ilustración de ejemplo" : "");
          cap.appendChild(b); cap.appendChild(sp);
          var n = (it.proceso || []).length;
          if (n) {
            var ver = document.createElement("span"); ver.className = "gal-ver";
            ver.textContent = "Ver el proceso · " + n + " pasos →";
            cap.appendChild(ver);
          }
          btn.appendChild(img); btn.appendChild(cap);
          li.appendChild(btn);
          galEl.appendChild(li);
        });
        reveal($$("li", galEl));
        galEl.addEventListener("click", function (e) {
          var b = e.target.closest(".gal-open"); if (!b) return;
          abrirVisor(g.items[+b.getAttribute("data-i")], nombres, b);
        });
      })
      .catch(function () {
        filt.textContent = "";
        galEl.innerHTML = '<li class="gal-error">No se ha podido cargar la galería. Si abres la web desde un archivo local, usa un servidor (por ejemplo <code>python -m http.server</code>).</li>';
      });
  }

  /* ---- 6b. Visor de un trabajo: fotos del proceso paso a paso ----
     Cada paso muestra su foto real (galeria.json -> proceso[].archivo) o, si aún no hay, un hueco «foto pendiente». */
  var visor = $("#visor"), vActual = null, vPaso = 0, vOrigen = null;
  function abrirVisor(it, nombres, origen) {
    if (!visor || !it) return;
    vActual = it; vOrigen = origen; vPaso = 0;
    $("#visor-t").textContent = it.titulo;
    $("#visor-cat").textContent = nombres[it.categoria] || it.categoria;
    var ol = $("#visor-pasos"); ol.textContent = "";
    (it.proceso || []).forEach(function (p, i) {
      var li = document.createElement("li");
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-paso", i);
      if (p.archivo) {
        var im = document.createElement("img"); im.src = p.archivo; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
        b.appendChild(im);
      } else {
        var ph = document.createElement("span"); ph.className = "mini-ph"; ph.textContent = i + 1; b.appendChild(ph);
      }
      var t = document.createElement("span"); t.className = "mini-t"; t.textContent = p.paso;
      b.appendChild(t);
      li.appendChild(b); ol.appendChild(li);
    });
    mostrarPaso(0);
    if (typeof visor.showModal === "function") visor.showModal(); else visor.setAttribute("open", "");
    document.documentElement.classList.add("visor-abierto");
  }
  function mostrarPaso(i) {
    var pasos = vActual.proceso || [];
    if (!pasos.length) return;
    vPaso = (i + pasos.length) % pasos.length;
    var p = pasos[vPaso], caja = $("#visor-foto");
    caja.textContent = "";
    if (p.archivo) {
      var im = document.createElement("img"); im.src = p.archivo; im.alt = p.alt || p.paso; im.decoding = "async";
      caja.appendChild(im);
    } else {
      // Hueco honesto: la ilustración del trabajo, atenuada, con el aviso de que falta la foto real
      var ph = document.createElement("div"); ph.className = "visor-ph";
      var fondo = document.createElement("img"); fondo.src = vActual.archivo; fondo.alt = "";
      var aviso = document.createElement("div"); aviso.className = "visor-ph-t";
      var n = document.createElement("b"); n.textContent = "Foto real pendiente";
      var pend = document.createElement("span"); pend.className = "pendiente";
      pend.textContent = "[COMPLETAR: foto de «" + p.paso + "»]";
      aviso.appendChild(n); aviso.appendChild(pend);
      ph.appendChild(fondo); ph.appendChild(aviso); caja.appendChild(ph);
    }
    $("#visor-n").textContent = "Paso " + (vPaso + 1) + " de " + pasos.length;
    $("#visor-paso").textContent = p.paso;
    $("#visor-texto").textContent = p.texto || "";
    $$("#visor-pasos button").forEach(function (b, j) {
      if (j === vPaso) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    var unico = pasos.length < 2;
    $$(".visor-nav", visor).forEach(function (b) { b.hidden = unico; });
  }
  if (visor) {
    visor.addEventListener("click", function (e) {
      if (e.target === visor || e.target.closest("[data-cerrar]")) { visor.close(); return; }   // clic fuera o en la X
      var nav = e.target.closest(".visor-nav"); if (nav) { mostrarPaso(vPaso + +nav.getAttribute("data-dir")); return; }
      var mini = e.target.closest("[data-paso]"); if (mini) mostrarPaso(+mini.getAttribute("data-paso"));
    });
    visor.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { mostrarPaso(vPaso + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { mostrarPaso(vPaso - 1); e.preventDefault(); }
    });
    // Deslizar con el dedo en el móvil
    var x0 = null;
    visor.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    visor.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) mostrarPaso(vPaso + (dx < 0 ? 1 : -1));
    });
    visor.addEventListener("close", function () {
      document.documentElement.classList.remove("visor-abierto");
      if (vOrigen) vOrigen.focus();
    });
  }

  /* ---- 7. Formulario de presupuesto (sin servidor: prepara el mensaje en WhatsApp o correo) ---- */
  var form = $("#form-presupuesto");
  if (form) {
    var err = $("#form-err");
    var obligatorios = ["empresa", "persona", "tipo"];
    var f = form.elements;
    var val = function (n) { return (f[n].value || "").trim(); };

    var mensaje = function () {
      var v = function (n) { return val(n) || "—"; };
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
    };
    var valido = function () {
      var faltan = obligatorios.filter(function (n) { return !val(n); });
      obligatorios.forEach(function (n) { f[n].setAttribute("aria-invalid", String(faltan.indexOf(n) > -1)); });
      if (!faltan.length) { err.textContent = ""; return true; }
      err.textContent = "Rellena al menos: " + faltan.map(function (n) {
        return f[n].labels[0].textContent.replace("*", "").trim();
      }).join(", ") + ".";
      f[faltan[0]].focus();
      return false;
    };
    // Al corregir un campo, se quita su marca de error
    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true" && e.target.value.trim()) e.target.setAttribute("aria-invalid", "false");
    });

    $("#enviar-wa").addEventListener("click", function () {
      if (!valido()) return;
      window.open("https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(mensaje()), "_blank", "noopener");
    });
    $("#enviar-mail").addEventListener("click", function () {
      if (!valido()) return;
      var asunto = "Solicitud de presupuesto — " + val("empresa");
      location.href = "mailto:" + D.email + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(mensaje());
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
  }

  /* ---- 8. Mapa OpenStreetMap (iframe con loading="lazy": se pide al acercarse a la sección) ---- */
  var mapa = $("#mapa");
  if (mapa && dir.lat && dir.lon) {
    var d = 0.004, bbox = [dir.lon - d * 1.6, dir.lat - d, dir.lon + d * 1.6, dir.lat + d].join(",");
    mapa.src = "https://www.openstreetmap.org/export/embed.html?bbox=" + bbox + "&layer=mapnik&marker=" + dir.lat + "," + dir.lon;
  }
})();
