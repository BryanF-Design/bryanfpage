# Matriz de seguimiento del rediseño

- **Base:** commit `57c7b33`. **Rama:** `claude/admiring-galileo-4ne91s`.
- **Última ruta revisada:** todas, con la compilación final (24 de diciembre de 2026).
- **Siguiente tarea:** revisar los pendientes del final con credenciales de prueba, antes de publicar.
- Nada de esto está en producción. Todas las pruebas corrieron en local, con las APIs externas simuladas.

## Matriz

| URL o patrón y variantes | Objetivo y contenido que debe conservarse | Acciones e integraciones | Destino tras el rediseño | Prueba y resultado |
| --- | --- | --- | --- | --- |
| `/` · `#home` `#projects` `#casos-de-estudio` `#conoce` `#servicios-entrada` `#proceso` `#precios` `#faq` `#contacto` | Presentar a Bryan, enseñar 29 sitios, casos, servicios de entrada, proceso, configurador, marcas, preguntas y contacto | WhatsApp, Lumina, configurador, enlaces a sitios reales, anclas heredadas | Misma URL y anclas. Portada "El corte", proyectos en láminas e índice completo | Pasa: 8 anchos, horizontal, 200 %, 7 idiomas, intro, anclas, retroceso |
| `/crear-web` · `#precios` · `?plan` `&modules` `&sections` `&mode` `&currency` | Cotizar y pagar. Precios, módulos, anticipo y moneda sin cambios | Stripe, Mercado Pago, transferencia BBVA, cotización por correo | Misma URL y parámetros. Tres pasos y resumen con total fijo | Pasa con pasarelas simuladas: totales, persistencia, error de pago, correo. Falta cobro real |
| `/casos` · `#casos-de-estudio` y un ancla por caso | Cuatro casos: problema, decisión y resultado | Enlaces a los cuatro sitios | Misma URL y anclas. Una doble página por caso | Pasa |
| `/conoceme` · `#bryan` `#stack` | Trayectoria, forma de trabajar, certificaciones | WhatsApp, CV, tarjeta | Misma URL | Pasa |
| `/lumina` · `#lumina` | Qué hace la asesora con IA | Chat (`/api/openai-chat`), cotización armada | Misma URL. El chat vive en la página; en las demás abre como panel | Pasa con respuestas simuladas, incluida la caída del servicio. Falta con clave real |
| `/contacto` · `#presencia` `#faq` | Canales, horario y mensaje guiado | WhatsApp, correo, teléfono | Misma URL. Redactor con validación | Pasa: errores, foco, mensaje resultante |
| `/desarrollo-web-mexico` `/diseno-web-mexico` `/diseno-ux-ui-mexico` `/paginas-web-para-negocios` `/software-a-medida-mexico` `/mantenimiento-web-mexico` · `#servicio` | Páginas de servicio para buscadores: problema, entrega, proceso, preguntas | WhatsApp con mensaje propio, cotizador, enlaces entre servicios | Mismas URLs, títulos, descripciones, canónicas y JSON-LD | Pasa: metadatos idénticos a la base |
| `/sistema-para-barberias` · `#barber-os` | Barber OS: cifras de CortMart, funciones, prueba de 14 días, preguntas | WhatsApp, sitio de CortMart | Misma URL y condiciones de la prueba, sin cambios | Pasa |
| `/cv` | CV jugable, descarga y navegación por niveles | Idioma, descarga, enlaces | Misma URL y mecánica. Contraste y etiquetas corregidos | Pasa: teclado y arrastre |
| `/tarjeta` · `?utm_source=…` | Tarjeta digital: voltear, QR, guardar contacto | vCard, QR, Google Wallet | Misma URL. Sin barra inferior para no competir | Pasa: vCard y QR. Falta Google Wallet con credenciales |
| `/gracias` · `?status` `&provider` y los parámetros con que regresan Stripe y Mercado Pago | Confirmar el pago y recibir el briefing | `/api/payment-status`, `/api/onboarding-submit`, analítica | Misma URL. Antes era HTML estático; ahora comparte el sistema | Pasa: tres estados, envío correcto y con error |
| `/privacidad` · `/terminos` | Texto legal literal | Enlaces internos | Mismas URLs. Antes eran HTML estático | Pasa: 16 de 16 y 12 de 12 fragmentos originales presentes; ningún enlace perdido |
| 404 | Orientar y regresar al inicio | Cuenta regresiva que se puede detener | Misma conducta | Pasa: responde 404, pausa y redirige |
| `/fundador` `/conoce-a-bryan` `/index.html` `/crear-web.html` `/privacidad.html` `/terminos.html` `/gracias.html` | Enlaces heredados | Redirecciones | Sin cambios | Pasa: mismos códigos y destinos |
| `/sitemap.xml` `/robots.txt` `/manifest.webmanifest` e imágenes para compartir | SEO | — | Mismas URLs; fechas al día e imagen social nueva | Pasa: 39 URLs comparadas contra la base |
| `/api/*` | Contratos de datos | Pasarelas, correo, IA, webhooks | **Código sin tocar** | Mismos códigos sin credenciales |

## Decisiones

- **Firma: "El corte".** Es la barra lima del logotipo, inclinada 17°. También se lee como la "/" del código: diseño / código, la misma persona. Marca la portada, la página activa, los botones y los cambios de sección.
- **Portada.** Comparé dos. A: retrato a la izquierda sobre azul y texto a la derecha; escondía el trabajo. **B, elegida:** texto a la izquierda y Bryan cruzando la costura sobre sitios reales; enseña obra y autor al mismo tiempo y deja una zona de lectura limpia.
- **Voz.** Primera persona y directa; concreta, con cifras y condiciones; cercana, en español de México.
- **Titular.** Opciones: "Diseño y programo tu página web." / **"El que te contesta diseña y programa tu página web."** / "Haz que pase: tu web diseñada y programada por una sola persona."
- **Tipografía.** Saira condensada para rótulos, Schibsted Grotesk para leer.
- **Barra inferior en celular y tableta.** Proyectos, Cotizar, WhatsApp, Lumina y Más. Junta en una pieza lo que antes eran menú, dock y botones flotantes. Se oculta al escribir, en `/cv` y en `/tarjeta`.
- **Retirado.** Intro 3D de la laptop, marquesina, tarjetas de estadísticas y páginas HTML estáticas.

## Pruebas

| Prueba | Resultado |
| --- | --- |
| `npx tsc --noEmit` y `npm run build` | Sin errores |
| ESLint (react, hooks, jsx-a11y, next), en una sola pasada fuera del repo | 5 avisos (4 de accesibilidad y 1 de hooks), revisados uno por uno: intencionales o falsos positivos |
| Funcionales con navegador | 89 de 89 |
| Intro: repetir, interrumpir, sin JS, sin CSS, movimiento reducido | 20 de 20 |
| 19 rutas × 320, 375, 390, 430, 768, 1024, 1440 y 1920 px | 152 cargas sin desbordes, errores de consola, ids repetidos ni imágenes rotas |
| Horizontal, alturas bajas, anchos intermedios y seis idiomas más | Sin desbordes |
| Texto al 200 % | Legible; en 1440 px dos botones rebasan su caja de 5 a 10 px sin tapar nada |
| axe, 38 cargas | 0 violaciones (antes, contraste insuficiente en 22) |
| Red lenta (400 kbps, 400 ms, CPU ×4) | Título visible en 3 s; menú y WhatsApp responden |

### Lighthouse en laboratorio, antes → después

| Ruta | Celular: puntaje | Celular: LCP | Escritorio: puntaje | Escritorio: LCP |
| --- | --- | --- | --- | --- |
| `/` | 35 → 93 | 11.6 s → 1.9 s | 46 → 100 | 2.5 s → 0.6 s |
| `/casos` | 81 → 99 | 4.5 s → 2.1 s | 98 → 100 | 0.9 s → 0.5 s |
| `/crear-web` | 77 → 100 | 5.8 s → 1.1 s | 93 → 100 | 1.6 s → 0.3 s |
| `/diseno-web-mexico` | 77 → 99 | 5.2 s → 2.2 s | 98 → 100 | 1.0 s → 0.5 s |

Accesibilidad: 96–100 → 100 en las cuatro. Buenas prácticas y SEO: 100 antes y después. CLS máximo: 0.018.
`/` (ambos) y `/casos` en celular se midieron con la compilación final; el resto, una compilación antes de los últimos ajustes de estilos.

El contenedor no tiene GPU, así que el 3D anterior sale peor de lo que se vería en un equipo real. La analítica estuvo bloqueada en ambas mediciones.

## Fallas que ya existían

Son anteriores al rediseño, no regresiones:

1. **El briefing de `/gracias` nunca llegaba.** Mandaba `phone` y `email`; la API pide `contactPhone` y `contactEmail`, y respondía 400 mientras la página decía "recibí tu briefing". Corregido.
2. **El chat decía que la conversación se quedaba en el dispositivo**, aunque los mensajes van a un proveedor de IA. Texto corregido en los siete idiomas.
3. **"Pago verificado por…" aparecía sin pago confirmado.** Ahora solo sale con `status=success`.
4. **Las páginas legales cargaban otro contenedor de etiquetas** (`GTM-TMZWGFVJ`). Ahora usan la misma analítica que el resto.
5. `/favicon.ico` responde 404 antes y después; el icono se sirve desde `/icon.png`.

## Pendientes y evidencia que falta

- Pagos reales de Stripe y Mercado Pago, sus webhooks, correos, Lumina con clave real y Google Wallet: solo se probaron simulados.
- Teléfonos físicos, teclado de iOS y lector de pantalla real.
- Datos de campo de Core Web Vitals, disponibles después de publicar.
- El Aviso de Privacidad no menciona al proveedor de IA del chat. El texto legal quedó literal; requiere decisión de Bryan.
- El CV dice "150+ digital projects" y el sitio "+100 proyectos". Falta confirmar la cifra.
- Archivos que ya no se usan y pueden borrarse: `public/models/civic`, `public/models/intro/laptop.glb`, logos de pago anteriores y la dependencia `dotted-map`.
