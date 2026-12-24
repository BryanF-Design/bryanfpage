// Source-of-truth dictionary. Every other locale file is typed against this
// shape (see dictionaries/index.ts) so a missing key is a compile error, not
// a silent fallback to Spanish at runtime.
const es = {
  nav: {
    inicio: "Inicio",
    proceso: "Proceso",
    proyectos: "Proyectos",
    precios: "Precios",
    faq: "FAQ",
    cliente: "¿Ya eres cliente?",
    armaTuWeb: "Arma tu web",
    skipToContent: "Saltar al contenido",
    backToTop: "Volver arriba",
    serviciosEntrada: "Servicios de entrada",
    lumina: "Lumina",
    servicios: "Servicios",
    conoceme: "Conoce a Bryan",
    contacto: "Contacto",
    casos: "Casos de estudio",
  },
  /** Portada del inicio. Tres líneas: el corte manual es parte del diseño. */
  cover: {
    lines: ["El que te contesta", "diseña y programa", "tu página web."],
    lead:
      "Soy Bryan. Me escribes a mí, yo dibujo tu sitio, escribo el código y lo publico. Desde $3,500 MXN y desde 3 días hábiles.",
    whatsapp: "Escríbeme por WhatsApp",
    factsLabel: "Datos del estudio",
    facts: ["6 años haciendo webs", "+100 proyectos entregados"],
    presence: "Proyectos en México, España y Francia",
    photoAlt: "Bryan F., diseñador y desarrollador de BryanF Design",
    behind: "Los sitios de atrás ya están en línea",
  },
  /** Menú completo: índice con una línea por destino. */
  menu: {
    open: "Menú",
    title: "Todo el sitio",
    here: "Estás aquí",
    work: "Trabajo",
    services: "Servicios",
    settings: "Ajustes",
    cv: "CV jugable",
    card: "Tarjeta digital",
    client: "¿Ya eres cliente? Entra a Access",
    lines: {
      projects: "Sitios en línea que puedes abrir ahora mismo",
      cases: "Cuatro proyectos contados desde el problema",
      quote: "Elige un paquete, ve el precio y paga en línea",
      entry: "Tarjeta, firma de correo o landing, desde $350",
      process: "Cinco pasos, de la cotización al seguimiento",
      about: "La persona que diseña y programa tu sitio",
      cv: "Mi trayectoria en forma de videojuego",
      lumina: "La asesora con IA que contesta a cualquier hora",
      contact: "WhatsApp, correo, teléfono y preguntas frecuentes",
      card: "Mis datos de contacto en una sola página",
    },
  },
  /** Barra inferior en teléfono y tableta. */
  bar: {
    label: "Accesos rápidos",
    projects: "Proyectos",
    quote: "Cotizar",
    lumina: "Lumina",
    more: "Más",
  },
  process: {
    title: "Cinco pasos y siempre sabes en cuál vamos",
    subtitle:
      "Te digo qué sigue, qué necesito de ti y cuándo lo vas a ver. Entrego desde 3 días hábiles y sigo contigo después de publicar.",
    stepsLabel: "Pasos del proceso",
    steps: [
      {
        title: "Cotización",
        content:
          "Te mando una propuesta clara con alcance, tiempos y precio. Sin letras chiquitas.",
      },
      {
        title: "Brief",
        content:
          "Platicamos de tu negocio, de lo que quieres lograr y de a quién le hablas. Con eso definimos el contenido.",
      },
      {
        title: "Desarrollo",
        content:
          "Diseño la interfaz y la programo: que se vea bien en el celular, cargue rápido y pase las Core Web Vitals.",
      },
      {
        title: "Lanzamiento",
        content:
          "Publico tu sitio con SEO técnico y medición, para que desde el primer día sepas quién llega y qué busca.",
      },
      {
        title: "Seguimiento",
        content:
          "Te acompaño un mes después de la entrega y te doy acceso a Access BryanF, tu espacio de cliente en línea: ahí ves el calendario de tu proyecto y tienes guardados en privado los accesos de tu sitio.",
      },
    ],
  },
  stack: {
    title: "Con esto trabajo todos los días",
    subtitle:
      "Elijo cada herramienta por lo que tu proyecto necesita, no por moda: que el sitio cargue bien, crezca contigo y sea fácil de mantener.",
    ctaPrimary: "Ver proyectos",
    filters: { front: "Lo que se ve", back: "Lo que lo mueve", tools: "Diseño, cobros y publicación" },
  },
  projects: {
    title: "Ábrelos. Todos están en línea.",
    subtitle:
      "He hecho sitios para giros tan distintos como miel, aduanas y laboratorios clínicos. Entra a cada uno y revísalo como lo haría un cliente.",
    open: (name: string) => `Abrir ${name}`,
    recent: "Recién publicados",
    directory: (n: number) => `Los ${n} sitios`,
    directoryNote: "Pasa el cursor para ver cada portada. El enlace abre el sitio real en otra pestaña.",
    directoryNoteTouch: "Toca cualquiera para abrir el sitio real en otra pestaña.",
    showAll: (n: number) => `Ver los ${n} sitios`,
    showLess: "Ver menos",
    casesHeading: "Qué pidieron, qué decidí y cómo quedó",
    casesSubtitle: "Cuatro proyectos por dentro, con la decisión de diseño que cambió cada uno.",
    descs: {
      "goldenrepublic-com-mx": "Bienes raíces",
      "serviciosecem-com-mx": "Asesoría contable y fiscal",
      "industriastritton-com": "Mezclado y molienda industrial",
      "nkmohcafe-com": "Café de especialidad",
      "playerapublimax-com": "Playeras personalizadas",
      "proshieldmexico-com": "Protección patrimonial",
      "homeflowoficial-com": "Plataforma digital",
      "prefabricadosmx-com": "Prefabricados de concreto",
      "efficientplasticolors-com": "Concentrados de color para plástico",
      "ndt360-com-mx": "Pruebas no destructivas",
      "kafi-com-mx": "Espacios de trabajo",
      "mielyabejas-mx": "Miel artesanal, del campo a tu mesa",
      "bravologix-com-mx": "Logística y transporte",
      "verticlean-com-mx": "Limpieza profesional",
      "distribuidorajemar-com": "Distribución de suministros",
      "gruposum-com": "Experiencias que conectan equipos",
      "grupocosma-com": "Construcción y servicios",
      "koi-arquitectura-vercel-app": "Arquitectura",
      "repissa-vercel-app": "Marca y sitio web",
      "nezga-arquitectos-vercel-app": "Arquitectura y construcción",
      "epiko-vercel-app": "Producción de eventos",
      "element-experiences-com": "Experiencias y eventos",
      "gecomex-web-vercel-app": "Logística y aduanas internacionales",
      "ceahestructural-com-mx": "Soluciones estructurales FRP y PVC",
      "mixteca-web-vercel-app": "Hortalizas y aromáticas de Puebla",
      "urban-flip-com": "Compra y venta de propiedades",
      "bioslaboratorios-com": "Laboratorio de análisis clínicos",
      "haften-lyart-vercel-app": "Expertos en HVAC/R y BMS",
      "sermaqro-com": "Renta y venta de maquinaria ligera",
    } as Record<string, string>,
    caseLabels: {
      problem: "Problema",
      decision: "Decisión",
      result: "Resultado",
      metric: "En números",
    },
    cases: {
      "koi-arquitectura-vercel-app": {
        problem:
          "Traducir necesidades y estilos de vida en espacios, sin reducir la arquitectura a una galería.",
        decision:
          "Ordenar el relato en escucha, diseño, construcción y acompañamiento, con el proyecto como evidencia.",
        result:
          "Un sitio que explica el proceso, el valor de intervenir y abre contacto directo en el mismo recorrido.",
        metric:
          "4 etapas del servicio (escucha, diseño, construcción y acompañamiento) en un solo recorrido, con contacto directo al final.",
      },
      "element-experiences-com": {
        problem:
          "Reunir rutas abiertas, experiencias privadas y servicios corporativos sin diluir el propósito de la marca.",
        decision:
          "Separar la oferta por tipo de experiencia y sostenerla con calendario, niveles y acciones para reservar o cotizar.",
        result:
          "Un recorrido donde cada visitante identifica su experiencia y llega a la acción adecuada.",
        metric:
          "3 líneas de oferta (rutas abiertas, experiencias privadas y servicios corporativos), cada una con su forma de reservar o cotizar.",
      },
      "efficientplasticolors-com": {
        problem:
          "Explicar un catálogo técnico de masterbatch y aditivos y facilitar la igualación de color.",
        decision:
          "Convertir el color en una herramienta interactiva: buscador Pantone®, catálogo por familias y cotización directa.",
        result:
          "El sitio permite explorar tonos y productos y generar una solicitud por WhatsApp desde el mismo flujo.",
        metric:
          "De un catálogo técnico a 3 herramientas en un mismo flujo: buscador Pantone®, catálogo por familias y cotización por WhatsApp.",
      },
      "nkmohcafe-com": {
        problem:
          "Contar el origen de Zongolica y, a la vez, presentar café de especialidad y soluciones para negocios.",
        decision:
          "Combinar relato de origen, perfiles de servicio y producto con accesos claros a cotización.",
        result:
          "El sitio diferencia especialidad, café comercial y molienda, y guía al visitante hacia un pedido.",
        metric:
          "3 perfiles de café separados (especialidad, comercial y molienda), cada uno con su propio camino hacia un pedido.",
      },
    },
  },
  world: {
    title: "Dónde he trabajado",
    subtitle:
      "He trabajado con clientes de México, España y Francia, en tres husos horarios distintos.",
    dragHint: "Arrastra el globo para girarlo",
    locations: {
      mexico: "México",
      spain: "España",
      france: "Francia",
    },
    localTime: "Hora local",
  },
  clients: {
    label: "Marcas que han confiado en mi trabajo",
  },
  entryServices: {
    title: "¿Todavía no necesitas un sitio completo?",
    subtitle:
      "Empieza con una pieza: una tarjeta, una firma de correo o una sola página. Las diseño con el mismo cuidado.",
    cta: "Preguntarle a Lumina",
    example: "Mira la mía",
    note: "Precios en pesos mexicanos (MXN). ¿Tu proyecto es más grande? Lo combinamos con un sitio completo; pregúntale a Lumina.",
    items: [
      {
        id: "tarjetaDigital",
        name: "Tarjeta de presentación digital",
        price: "$900 MXN",
        desc: "Tu perfil de contacto en una página propia, con botón para guardar tus datos y código QR.",
        features: [
          "Página pública con tus datos",
          "Botón para guardar contacto (vCard)",
          "Código QR personalizado",
          "Diseño alineado a tu marca",
        ],
        question: "Quiero información sobre la tarjeta de presentación digital",
      },
      {
        id: "tarjetaImprimible",
        name: "Tarjeta de presentación imprimible",
        price: "$650 MXN",
        desc: "Diseño físico listo para imprimir, con código QR que conecta con tu presencia digital.",
        features: [
          "Diseño frontal y posterior",
          "Código QR de contacto",
          "Archivos listos para imprenta",
          "2 rondas de ajustes",
        ],
        question: "Quiero información sobre la tarjeta de presentación imprimible",
      },
      {
        id: "firmaCorreo",
        name: "Firma de correo profesional",
        price: "$350 MXN",
        desc: "Que cada correo que envíes se vea tan profesional como tu marca.",
        features: [
          "Compatible con Gmail, Outlook y Apple Mail",
          "Datos de contacto y redes",
          "Instalación guiada",
          "Variante para equipo",
        ],
        question: "Quiero información sobre la firma de correo profesional",
      },
      {
        id: "kitPresencia",
        name: "Kit de presencia digital",
        price: "$1,500 MXN",
        desc: "Tarjeta digital, firma de correo y QR en un solo paquete, con descuento sobre comprarlos por separado.",
        features: [
          "Tarjeta digital + firma de correo",
          "Código QR incluido",
          "Portada para redes sociales",
          "Tratamiento de foto de perfil",
        ],
        question: "Quiero información sobre el kit de presencia digital",
      },
      {
        id: "landingEsencial",
        name: "Landing page esencial",
        price: "Desde $2,000 MXN",
        desc: "Una página sencilla para presentarte o lanzar algo, sin el alcance de un sitio completo.",
        features: [
          "Ideal para profesionistas, eventos y negocios locales",
          "SEO técnico básico incluido",
          "Entrega desde 3 días hábiles",
          "Estructura enfocada en un solo objetivo",
        ],
        question: "Quiero información sobre la landing page esencial",
      },
    ],
  },
  configurator: {
    eyebrow: "Configurador",
    title: "Arma tu web y paga en línea",
    subtitle:
      "Elige un paquete, suma los módulos que necesites y el total cambia al momento. Pagas con tarjeta, Mercado Pago o transferencia.",
    step1: "1. Elige tu paquete",
    plans: {
      full: {
        name: "Desarrollo Web",
        desc: "Tu sitio a la medida, rápido y pensado para que te contacten.",
      },
      update: {
        name: "Actualización",
        desc: "Una renovación de verdad para tu web actual: diseño y velocidad.",
      },
      maintenance: {
        name: "Mantenimiento",
        desc: "Tu sitio siempre al día, seguro y respaldado. Por mes.",
      },
    },
    step2: "2. Módulos extra",
    modules: {
      ecommerce: "E-commerce / tienda en línea",
      payments: "Pasarela de pagos",
      maintenance: "Mantenimiento especializado",
    },
    extraSections: "Secciones adicionales",
    perUnit: "c/u",
    removeSection: "Quitar sección",
    addSection: "Agregar sección",
    step3: "3. Modalidad de pago",
    paymentFull: "Pago completo (100%)",
    paymentAdvance: "Anticipo (50%)",
    currencyLabel: "Moneda",
    currencyNote: (rate: string) =>
      `Conversión redondeada aprox. a ${rate} MXN por USD. Si Mercado Pago no admite USD, se cobra el equivalente en MXN.`,
    summary: "Tu resumen",
    totalProject: "Total proyecto",
    payNow: "A pagar ahora",
    additionalSectionsLabel: (n: number) => `Secciones adicionales x${n}`,
    opening: (label: string) => `Abriendo ${label}…`,
    openFailed: (reason: string) =>
      `No se pudo abrir el pago (${reason}). Intenta con transferencia o escríbeme por WhatsApp.`,
    noPaymentLink: "No se recibió la liga de pago. Intenta de nuevo.",
    connectionError: "Error de conexión. Intenta de nuevo o usa WhatsApp.",
    transferInstructions: (amount: string) => `Transfiere ${amount} y envía tu comprobante.`,
    bank: {
      banco: "Banco",
      titular: "Titular",
      cuenta: "Cuenta",
      clabe: "CLABE",
      swift: "SWIFT",
    },
    copyLabel: (label: string) => `Copiar ${label}`,
    sendWhatsapp: "Enviar comprobante por WhatsApp",
    sendEmail: "Enviar comprobante por correo",
    emailQuote: "Enviar cotización por correo",
    securePaymentPrefix: "Pago seguro. Al continuar aceptas nuestros",
    terms: "Términos",
    and: "y",
    privacyNotice: "Aviso de Privacidad",
    whatsappTransferMsg: (opts: {
      plan: string;
      modules: string;
      mode: string;
      total: string;
      payNow: string;
    }) =>
      `Hola, quiero pagar mi proyecto por transferencia.\n\nPlan: ${opts.plan}\nMódulos: ${opts.modules}\nModalidad: ${opts.mode}\nTotal proyecto: ${opts.total}\nPago ahora: ${opts.payNow}`,
    modeFullLabel: "Pago completo",
    modeAdvanceLabel: "50% anticipo",
    viewSummary: "Ver resumen y pagar",
    payPrimaryNote: "Con tarjeta de crédito o débito, por Stripe",
    payAltTransfer: "transferencia",
    payWith: "Pagar con",
    todayAdvance: (now: string, rest: string) => `Hoy pagas ${now}. Los ${rest} restantes los pagas cuando te entregue el proyecto y lo apruebes.`,
    todayFull: (now: string) => `Hoy pagas ${now} y no queda nada pendiente.`,
    transferAlt: "Si prefieres, paga con tarjeta o Mercado Pago y arranca hoy.",
    checkoutOpen: (label: string) => `Tu pago con ${label} está abierto en otra pestaña.`,
    checkoutDone: "¿Ya terminaste tu pago?",
    verifyPayment: "Verificar pago",
    retryPayment: "Volver a intentarlo",
    checkingPayment: "Revisando tu pago…",
    paymentConfirmed: "¡Listo! Tu pago quedó confirmado. Te llevo al siguiente paso…",
    paymentPending: "Tu pago aparece en proceso. Puede tardar unos minutos en confirmarse; vuelve a verificar en un momento.",
    paymentNotFound: "Todavía no veo tu pago. Si ya pagaste, espera un par de minutos y vuelve a verificar; si no, vuelve a intentarlo.",
    paymentFailed: "El pago no se completó. Puedes intentarlo de nuevo o elegir otro método.",
    verifyError: "No pude revisar tu pago en este momento. Si ya pagaste, escríbeme por WhatsApp y lo confirmo.",
    popupBlocked: "Tu navegador bloqueó la pestaña de pago. Ábrela desde aquí:",
    openPayment: "Abrir pago",
    dismissNotice: "Cerrar aviso",
    emailLabel: "Tu correo",
    emailPlaceholder: "tu@correo.com",
    emailSend: "Enviar",
    emailSending: "Enviando…",
    emailSent: (email: string) => `Te la envié a ${email}. Si no la ves en unos minutos, revisa tu carpeta de spam.`,
    emailInvalid: "Revisa tu correo, parece que le falta algo.",
    emailFailed: "No pude enviarla en este momento. Te la paso por WhatsApp:",
    emailWhatsapp: "Recibirla por WhatsApp",
    whatsappQuoteIntro: "Hola, me gustaría recibir esta cotización:",
    none: "ninguno",
  },
  faq: {
    title: "Lo que conviene saber antes de empezar",
    subtitle: "Tiempos, costos, lo que necesito de ti y lo que te entrego.",
    items: [
      {
        title: "¿Cuáles son los tiempos de entrega?",
        content:
          "Desde 3 días hábiles, contando a partir de que tengo toda la información de tu negocio.",
      },
      {
        title: "¿Cuántos cambios puedo pedir?",
        content:
          "No pongo un límite de cambios. Prefiero ajustar lo necesario hasta que tu sitio quede como lo imaginaste.",
      },
      {
        title: "¿Cuál es tu horario de atención?",
        content:
          "De lunes a viernes, de 9:00 a 19:00, hora de la Ciudad de México.",
      },
      {
        title: "¿Cuáles son los costos?",
        content:
          "Los proyectos empiezan en $3,500 MXN. El precio final depende de lo que necesites, y antes de arrancar te paso una propuesta con todo claro.",
      },
      {
        title: "¿Qué se necesita para empezar?",
        content:
          "La información general de tu negocio, una llamada corta para entender lo que necesitas y un anticipo del 50%. El otro 50% lo pagas cuando el proyecto está entregado y aprobado.",
      },
      {
        title: "¿Qué se me entrega al final?",
        content:
          "Todos los accesos a tu página y a tus correos (si los creamos), además de una capacitación corta, de máximo 30 minutos, para que manejes lo básico de tu sitio.",
      },
      {
        title: "¿Qué incluye trabajar juntos?",
        content:
          "Dominio y hosting gratis por un año, correos ilimitados (1 GB cada uno) y un diseño hecho desde cero para tu marca. Te garantizo que el sitio se entrega completo y funcionando como lo acordamos, con los ajustes que hagan falta hasta que lo apruebes. La garantía no cubre fallas por cambios que otra persona haga al código, caídas de servidores ajenos o mal uso del panel después de la capacitación.",
      },
    ],
    notFound: "¿No encontraste tu respuesta? Escríbeme y lo platicamos.",
    sendWhatsapp: "Preguntar por WhatsApp",
  },
  closingCta: {
    title: "Haz que pase.",
    subtitle: "Arma tu web, elige cómo pagar y arrancamos. Proyectos desde $3,500 MXN.",
    ctaPrimary: "Arma tu web",
    ctaSecondary: "Escríbeme por WhatsApp",
  },
  about: {
    title: "Soy Bryan. Yo diseño la experiencia y también escribo el código.",
    subtitle:
      "Trabajo contigo sin capas de agencia. La misma persona que escucha tu idea toma las decisiones de diseño y lleva el proyecto hasta producción.",
    photoAlt: "Bryan diseñando y desarrollando en su escritorio",
    inspiration:
      "Me gustan los autos bien hechos y las redes bien armadas, y eso se nota en mi trabajo. Un ejemplo: en el sitio de Efficient Plasticolors convertí un catálogo técnico de colores en un buscador Pantone® donde el cliente encuentra su tono y pide cotización por WhatsApp sin salir de la página. Ese es el detalle que cuido en cada proyecto: que cada pieza conecte con la siguiente.",
    // Fragmento final de `inspiration` que se resalta (debe aparecer tal cual).
    inspirationAccent: "que cada pieza conecte con la siguiente",
    principlesLabel: "Mi forma de trabajar",
    principles: [
      {
        title: "Precisión",
        body: "Cada elemento tiene una razón.",
        detail: "Jerarquía · accesibilidad · detalle",
      },
      {
        title: "Ritmo",
        body: "Una experiencia debe sentirse rápida antes de medirla.",
        detail: "Velocidad · movimiento · respuesta",
      },
      {
        title: "Conexión",
        body: "Diseño, código, SEO y negocio trabajan como un sistema.",
        detail: "Del primer clic al contacto",
      },
    ],
    ctaPrimary: "Trabajemos juntos",
    ctaSecondary: "Mira mi proceso",
    quote: "Cada web que ves aquí salió de este escritorio.",
  },
  luminaJourney: {
    title: "De la primera pregunta al arranque de tu proyecto",
    subtitle: "Puedes resolverlo todo en la misma plática o pasarle tu resumen a Bryan cuando quieras.",
    steps: [
      { title: "Te conoce", desc: "Le cuentas qué necesitas, a qué te dedicas y a quién le vendes." },
      { title: "Te recomienda", desc: "Sugiere el paquete y los módulos que mejor te quedan, y te explica por qué." },
      { title: "Te cotiza", desc: "Arma tu presupuesto al instante, con precios claros y sin letras chiquitas." },
      { title: "Te lleva al pago", desc: "Pagas con tarjeta, Mercado Pago o transferencia. Anticipo o pago completo, tú eliges." },
      { title: "Te acompaña", desc: "Recibes tu folio y tu comprobante, llenas tu briefing y arrancamos tu proyecto." },
    ],
  },
  luminaSection: {
    chatTitle: "Pregúntale aquí mismo",
    hint: "Tócala para cambiar su ánimo",
    badges: [
      { title: "Te lleva a donde necesitas", desc: "Te muestra la sección exacta, sin que busques." },
      { title: "Te enseña proyectos como el tuyo", desc: "Elige del portafolio los sitios más parecidos a tu giro." },
      { title: "Te deja tu web armada", desc: "Arma el cotizador frente a ti y le pasa tu resumen a Bryan." },
    ],
    privacy: "No escribas datos sensibles en el chat. Un servicio de IA procesa tus mensajes para responderte; el historial se guarda solo en esta pestaña.",
    quotePresets: ["Cotiza tu sitio a medida", "Cotiza tu tienda en línea", "Cotiza tu mantenimiento"],
    presetsTitle: "Cotiza en un clic",
    moods: {
      normal: "Modo normal",
      enfocada: "Modo enfocada",
      duda: "Modo curiosa",
      aburrida: "Modo aburrida",
      dormida: "Modo siesta",
    },
  },
  footer: {
    tagline: "Diseño y código, la misma persona. Desde la Ciudad de México.",
    navLabel: "Navegación",
    servicesLabel: "Servicios",
    legalLabel: "Legal y contacto",
    privacy: "Aviso de Privacidad",
    terms: "Términos y Condiciones",
    reviewGoogle: "Déjanos tu reseña en Google Maps",
    clientQuestion: "¿Ya eres cliente?",
    accessibility: "Accesibilidad",
    copyright: (year: number) => `© ${year} BryanF Design · Hecho en México`,
    acceptPrefix: "Al contactarnos aceptas nuestro",
    and: "y",
    services: {
      desarrolloWeb: "Desarrollo web",
      disenoWeb: "Diseño web",
      uxUi: "UX/UI",
      paginasNegocios: "Páginas para negocios",
      softwareMedida: "Software a medida",
      mantenimientoWeb: "Mantenimiento web",
      barberias: "Sistema para barberías",
    },
  },
  lumina: {
    name: "Lumina",
    greeting:
      "¡Hola! Soy <strong>Lumina</strong>, tu asesora en BryanF Design.<br>¿Te ayudo con precios, tiempos o a armar tu web?",
    quick: [
      "¿Cuánto cuesta una web?",
      "Muéstrame proyectos como el mío",
      "Quiero armar mi web",
    ],
    online: "Asesora IA · en línea",
    offline: "Sin conexión",
    thinking: "Pensando…",
    placeholder: "Escribe tu mensaje…",
    close: "Cerrar",
    send: "Enviar",
    open: "Abrir chat con Lumina",
    teaser: "¿Estás pensando en tu web? Pregúntame precios, tiempos o por dónde empezar.",
    teaserShort: "¿Dudas con tu web? Pregúntame.",
    quoteReady: "Tu cotización ya está armada. ¿Seguimos platicando?",
    typing: "Escribiendo…",
    retry: "Reintentar",
    actions: {
      go: "Llévame a {section}",
      quote: "Ver mi cotización armada",
      whatsapp: "Pasarle mi resumen a Bryan",
      whatsappIntro: "Hola Bryan, vengo de platicar con Lumina en tu sitio. Esto es lo que busco:",
      visit: "Abrir sitio",
      cases: "Casos de estudio",
    },
    languageInstruction: "español",
    errorFallback:
      "Ahorita no puedo responder. Escríbele a Bryan por <a href='https://wa.me/525663012505' target='_blank'>WhatsApp</a> y te contesta en cuanto pueda.",
    misunderstood: "Perdona, no te entendí. ¿Lo intentamos de nuevo?",
    connectionError:
      "Se cortó la conexión. Escríbele a Bryan por <a href='https://wa.me/525663012505' target='_blank'>WhatsApp</a>.",
  },
  languageNotice: {
    text:
      "Detectamos tu idioma automáticamente y guardamos tu elección en una cookie para recordarla en todo el sitio. Puedes cambiarlo cuando quieras.",
    dismiss: "Entendido",
  },
  /** Panel flotante de accesibilidad (vive fuera del proveedor: sigue a <html lang>). */
  a11y: {
    title: "Accesibilidad",
    textSize: "Tamaño de texto",
    decrease: "Disminuir tamaño de texto",
    increase: "Aumentar tamaño de texto",
    contrast: "Alto contraste",
    reduceMotion: "Reducir movimiento",
    underlineLinks: "Subrayar enlaces",
    readableSpacing: "Espaciado de lectura fácil",
    visibleFocus: "Foco de teclado visible",
    reset: "Restablecer",
    open: "Abrir opciones de accesibilidad",
    close: "Cerrar opciones de accesibilidad",
    closePanel: "Cerrar panel de accesibilidad",
  },
  /** Página 404 (la cuenta regresiva se pausa al interactuar). */
  notFound: {
    badge: "Error 404",
    titleLead: "¿Te",
    titleWord: "perdiste?",
    body: "Esta página no existe o cambió de lugar. En unos segundos te llevo de regreso al inicio.",
    homeNow: "Volver al inicio ahora",
    redirecting: (s: number) => `Redirigiendo en ${s}s`,
    paused: "Redirección pausada",
    stay: "Quedarme aquí",
    shortcutsLabel: "O ve directo a:",
    shortcutsAria: "Atajos",
  },
  languageSwitcher: {
    label: "Idioma",
  },
  /** Inicio: las dos formas de resolver una duda (persona o asesora IA). */
  duo: {
    title: "Pregúntame a mí o pregúntale a Lumina",
    bryanHours: "Lunes a viernes, de 9:00 a 19:00",
    bryanBody: "Te contesto yo, la misma persona que va a diseñar y programar tu sitio.",
    bryanCta: "Escríbeme por WhatsApp",
    bryanMore: "Conoce a Bryan",
    luminaHours: "A cualquier hora",
    luminaBody:
      "Mi asesora con IA te da precios, te enseña proyectos parecidos al tuyo y te deja la cotización armada.",
    luminaCta: "Hablar con Lumina",
    luminaMore: "Qué sabe hacer",
  },
  home: {
    casesAll: "Ver los cuatro casos",
    casesCta: (name: string) => `Leer el caso de ${name}`,
    faqMore: "Ver todas las preguntas",
  },
  /** Páginas a las que se movieron secciones del inicio. */
  pages: {
    breadcrumb: "Ruta de navegación",
    crearWeb: {
      help: "¿No sabes qué elegir? Pregúntale a Lumina",
    },
    lumina: {
      title: "Lumina cotiza contigo a cualquier hora",
      subtitle:
        "Es la asesora con IA de BryanF Design. Pregúntale precios, tiempos o qué necesita tu web: te responde al momento y te lleva a la cotización.",
    },
    contacto: {
      title: "Hablemos de tu proyecto",
      subtitle:
        "Escríbeme por donde te quede más cómodo. Si todavía no sabes qué poner, más abajo armamos el mensaje juntos.",
      email: "Correo",
      phone: "Teléfono",
      form: {
        title: "Arma tu primer mensaje",
        lead: "Con estos datos te puedo contestar algo útil desde la primera respuesta.",
        needLabel: "¿Qué necesitas?",
        needs: ["Una web nueva", "Renovar la que tengo", "Una tienda en línea", "Mantenimiento", "Otra cosa"],
        detailLabel: "Cuéntame de tu negocio",
        detailHelp: "Con tu giro y para cuándo la quieres basta para empezar.",
        nameLabel: "Tu nombre (opcional)",
        error: "Escribe al menos una línea sobre tu negocio para armar el mensaje.",
        sendWhatsapp: "Abrir WhatsApp con mi mensaje",
        sendMail: "Abrirlo en mi correo",
        openedWhatsapp: "Se abrió WhatsApp con tu mensaje. Falta que lo envíes tú.",
        openedMail: "Se abrió tu correo con el mensaje. Falta que lo envíes tú.",
        privacy: "Esta página no envía ni guarda lo que escribes.",
        subject: (need: string) => `${need}: quiero platicar mi proyecto`,
        message: (o: { need: string; detail: string; name: string }) =>
          `Hola, Bryan.${o.name ? ` Soy ${o.name}.` : ""}\n\nNecesito: ${o.need}\nMi negocio: ${o.detail}`,
      },
    },
    casos: {
      title: "Cuatro sitios, de la petición al resultado",
      subtitle:
        "Qué necesitaba cada negocio, qué decidí al diseñar y en qué quedó. Los cuatro están en línea para que los compruebes.",
    },
  },
} as const;

export default es;

// Widen the literal types `as const` gives us (e.g. the exact string
// "Portafolio") down to `string`, `string[]`, etc. — otherwise every other
// locale would be type-checked against the literal Spanish text instead of
// just the shape.
type DeepWiden<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? DeepWiden<U>[]
    : T extends (...args: infer A) => infer R
      ? (...args: A) => DeepWiden<R>
      : T extends object
        ? { -readonly [K in keyof T]: DeepWiden<T[K]> }
        : T;

export type Dictionary = DeepWiden<typeof es>;
