/* ==========================================================================
   DATOS DE LA EMPRESA — ÚNICO sitio donde hay que cambiar teléfonos, correo,
   dirección, etc. Toda la web (cabecera, portada, contacto, pie, páginas
   legales, datos estructurados y formulario) se rellena desde aquí.
   Lo que aún falta está marcado con [COMPLETAR…]; al sustituirlo, el aviso
   desaparece solo de la web.
   ========================================================================== */
window.DATOS = {
  nombreComercial: "Troqueles deVes",
  razonSocial: "Troqueles de Ves, S.L.",
  cif: "B42502690",                       // dato a validar con el titular
  lema: "Troqueles para Artes Gráficas y Cartonajes",
  fundacion: 2017,                        // constitución 18-04-2017 (Empresite); validar con el titular
  fechaConstitucion: "18 de abril de 2017",

  direccion: {
    linea1: "Pol. Ind. L'Alfaç, C/ Cádiz, 66",
    cp: "03440",
    localidad: "Ibi",
    provincia: "Alicante",
    // Coordenadas aproximadas de la calle Cádiz (OpenStreetMap). Ajustar al número 66 si se quiere afinar.
    lat: 38.6123181,
    lon: -0.5971723
  },

  telefonoFijo:  { texto: "965 55 30 36", tel: "+34965553036" },
  movil:         { texto: "625 12 17 89", tel: "+34625121789" },
  whatsapp:      "34625121789",           // sin + ni espacios (wa.me/34625121789)
  email: "troquelesdeves@gmail.com",

  horario: "[COMPLETAR: horario de atención]",
  redes: [],                              // p. ej. [{ nombre: "Instagram", url: "https://…" }]  (vacío = no se muestran)
  maquinas: "[COMPLETAR: número de máquinas / capacidades concretas]",

  zona: ["Ibi", "Alcoy", "Castalla", "Onil", "Cocentaina"],

  // Texto prellenado del botón de WhatsApp
  mensajeWhatsApp: "Hola, os escribo desde la web de Troqueles deVes. Quería pedir presupuesto de un troquel.",

  // URL pública cuando se publique (para datos estructurados). Dejar "" mientras no se sepa.
  urlWeb: "https://chusmb2005-stack.github.io/troqueles-de-ves/",

  // Datos registrales para el Aviso legal
  registroMercantil: "Sociedad inscrita en el Registro Mercantil de Alicante [COMPLETAR: tomo, folio y hoja]",
  fechaActualizacionLegal: "30 de noviembre de 2026"
};
