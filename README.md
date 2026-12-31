# BryanF Design

Sitio comercial de Bryan Fernando López en Next.js 16, React 19 y TypeScript. La portada, los servicios y el portafolio se entregan en español en el HTML inicial. El visitante puede cambiar de idioma. El dominio canónico es www.bryanfdesign.com.

## Desarrollo

Usa Node.js 24 y uno de los archivos de bloqueo del repositorio. Con npm, ejecuta `npm ci` y después `npm run dev`. El proyecto también admite `pnpm install --frozen-lockfile`. Mantén ambos archivos de bloqueo sincronizados.

Para una revisión local sin conexiones de pago ni de correo, deja las credenciales en blanco. Las variables privadas van en el entorno del servidor. Consulta `.env.example` para conocer sus nombres.

```sh
npm test
npm run typecheck
npm run lint
VERCEL_ENV=preview npm run build
VERCEL_ENV=preview npm run start -- --hostname 127.0.0.1 --port 3200
```

En otra terminal, ejecuta las pruebas de integración. Playwright necesita Chromium instalado o una ruta en `CHROMIUM_PATH`. Las pruebas usan el servidor local y simulan las respuestas externas.

```sh
node scripts/comprobar-estudio.mjs 3200
node scripts/comprobar-interacciones.mjs 3200
node scripts/comprobar-beth.mjs 3200
node scripts/comprobar-entrada.mjs 3200
node scripts/comprobar-invierno.mjs 3200
node scripts/medir-invierno.mjs 3200
node --import tsx scripts/comprobar-brief.mjs 3200
```

`BFD_CAPTURES` activa la escritura de capturas. Usa una ruta fuera del repositorio. El recorrido de Beth comprueba el enlace de SPEI desde el cotizador. El del brief arranca con la respuesta de los proveedores simulados y prueba el regreso, el archivo, los mensajes MIME y los reintentos. Solo usa direcciones de ejemplo. No requiere credenciales.

```sh
BFD_CAPTURES=/tmp/bfd/brief node scripts/comprobar-beth.mjs 3200
BFD_CAPTURES=/tmp/bfd node --import tsx scripts/comprobar-brief.mjs 3200
BFD_CAPTURES=/tmp/bfd/invierno node scripts/comprobar-invierno.mjs 3200
```

El reloj virtual cruza el 1 de enero de 2027 a las 06:00 UTC en tres zonas horarias. Comprueba la pintura del 7 a los 220 ms, la cabecera, los destellos, el teclado, la suspensión y la retirada del 7 de enero. La medición móvil conserva el reloj de animación real. Ejecuta varias pasadas sin otras compilaciones en curso. Los resultados corresponden a Chromium emulado.

Para repetir el cambio de año y el brief en WebKit, instala el navegador de Playwright con `npx playwright install webkit` y las bibliotecas de tu sistema. Si ya está instalado, admite `WEBKIT_PATH`. La aplicación sigue usando su política de seguridad. Playwright sirve localmente los recursos del origen HTTPS de prueba. Solo se necesita Chromium para imprimir el comprobante PDF de ejemplo.

```sh
BFD_ENGINE=webkit node scripts/comprobar-invierno.mjs 3200
BFD_ENGINE=webkit node --import tsx scripts/comprobar-brief.mjs 3200
```

La prueba de privacidad `BFD_TEST_PORT=3200 node tests/meta-pixel.mjs` necesita una compilación local **sin** `VERCEL_ENV=preview` y sin credenciales de servicios. Intercepta las solicitudes y sirve la aplicación desde el puerto local. La compilación de Preview deshabilita el aviso de marketing que esta prueba verifica.

## Experiencia

- `/` presenta proyectos navegables y cotización. El monograma se integra con el teléfono al abrir la portada por primera vez en la pestaña. `/?intro=1` reproduce la secuencia completa con WebGL y `/?intro=0` la omite. La tarjeta, los enlaces a secciones, el ahorro de datos y el movimiento reducido evitan la entrada automática. La nieve aparece en diciembre hasta el 6 de enero. El año entrante se aproxima desde el 26 de diciembre con horario de Ciudad de México.
- `/tarjeta` usa los datos de `lib/contact-card.ts` para el contacto, los QR y la descarga de vCard. Google Wallet solo se ofrece si está configurado.
- `/beth` conserva el chat en la pestaña. Las respuestas frecuentes y la negociación de alcance en español funcionan con el catálogo local. El cliente elige si abre el cotizador o comparte su resumen.
- `lib/catalog.ts` y `lib/quote.ts` determinan precios y anticipos. `lib/checkout.ts` vuelve a calcular los importes en el servidor. Las llamadas al modelo nunca inician pagos.
- `/sitemap.xml`, `/robots.txt` y `/llms.txt` se generan desde el proyecto. La URL anterior del chat redirige a Beth.
- `scripts/blender/beth-studio.py` genera las piezas 3D. `node scripts/render-social.mjs` captura las portadas para redes a partir de esas piezas y las fuentes locales.

## Rastreo y rutas retiradas

`/cv` se retiró sin sustituto y devuelve 404. `/suscripcion` permite consultar una oferta anterior y devuelve 200 con `noindex`. Ninguna de las dos debe aparecer en el sitemap. Los atajos con una sección equivalente se definen en `next.config.mjs`. La prueba `comprobar-estudio.mjs` verifica destinos, parámetros de campaña y fragmentos.

Cloudflare protege los correos del HTML mediante enlaces con un fragmento. El navegador los convierte en enlaces de correo. El rastreador que pide directamente `/cdn-cgi/l/email-protection` recibe un 404 de Cloudflare. Se excluye solo esa ruta en `app/robots.ts` y se mantiene accesible el script de decodificación. El 404 directo puede permanecer después de publicar. Verifica en producción el [archivo de robots](https://www.bryanfdesign.com/robots.txt) y los enlaces de correo en Contacto. [Documentación de Cloudflare](https://developers.cloudflare.com/fundamentals/reference/cdn-cgi-endpoint/)

## Prueba opcional con el proveedor de Beth

Beth usa `gpt-6-luna` mediante Chat Completions con `reasoning_effort: "none"` y `store: false`. Las instrucciones de desarrollador, el catálogo y el presupuesto de salida se fijan en el servidor. El navegador recibe solo el texto y las marcas de acción o el modo de guía. [Guía de migración de OpenAI](https://help.openai.com/en/articles/20001600)

La prueba siguiente puede generar **hasta tres consultas de pago**. No forma parte de `npm test`. Usa un servidor local de prueba como el de Desarrollo con una clave de prueba en `OPENAI_API_KEY` y `BETH_GUIDE_ONLY=0`. Reinicia el servidor si cambiaste su entorno. No pongas claves en el comando.

```sh
node --import tsx scripts/comprobar-beth-api.mjs 3200 --con-proveedor
```

Se contrastan una landing con anticipo, Barber OS en inglés y la imposibilidad de confirmar un pago. El verificador usa preguntas sintéticas, muestra tiempos y termina con error si solo responde la guía. Sus comprobaciones de texto son orientativas. Antes de publicar, comprueba también el diálogo completo, el importe del cotizador y el consumo en el panel de OpenAI. Un aviso `[Beth] Guía local` registra el modelo y el estado HTTP o la clase de fallo, sin guardar mensajes ni claves.

## Operación en Vercel

El entorno Preview desactiva cobros, comprobaciones de pago, correo, avisos de proveedores, Wallet y la consulta de datos bancarios. Los enlaces de contacto externos siguen funcionando.

En producción, usa una variable sensible `BFD_TRANSFER_DETAILS` con un objeto JSON de cadenas con claves `banco`, `titular`, `cuenta`, `clabe` y `swift`. La CLABE debe tener 18 dígitos. Solo se consulta al desplegar SPEI con una selección válida. Cualquier visitante que elija esta modalidad puede leer las instrucciones. Sin datos válidos se ofrece pedirlas por WhatsApp.

La ruta `/api/openai-chat` restringe modelo, longitud, roles y respuesta a 320 tokens. Aplica seis intentos por IP cada cinco minutos. En Vercel, la regla programática `beth-openai-v1` limita a 20 por IP por hora. La aplicación aplica también 120 solicitudes en 24 horas por proceso. Este último límite se reinicia con la instancia y no equivale a un presupuesto global. Si falta la regla, el proveedor falla o se agota la cuota, sigue disponible la guía local. Para desactivar el uso del proveedor, configura `BETH_GUIDE_ONLY=1` y vuelve a desplegar.

Antes de publicar, verifica en las consolas de pago los destinos firmados `/api/stripe-webhook` y `/api/mercadopago-webhook`. Stripe requiere su secreto de firma. Mercado Pago comprueba el pago directamente con el proveedor y valida la firma cuando está configurada. Las notificaciones usan Gmail o Resend. La deduplicación de avisos en memoria está limitada a cada instancia.

## Brief, comprobantes y panel

1. Configura en el servidor `GOOGLE_SENDER_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REFRESH_TOKEN` con permiso de envío. `GOOGLE_NOTIFICATION_EMAIL` es el buzón principal del estudio y por defecto coincide con el remitente. `BETH_NOTIFICATION_EMAIL` añade el segundo buzón del panel. Se envían correos separados. Sin esta última variable, Beth no recibe avisos. Mantén las direcciones privadas fuera del código y de las variables públicas.
2. En Stripe configura `STRIPE_SECRET` y el `STRIPE_WEBHOOK_SECRET` propio del destino. Suscribe `checkout.session.completed` y `checkout.session.async_payment_succeeded`. La ruta requiere la firma válida y un pago positivo confirmado del flujo del sitio. En Mercado Pago usa `MP_ACCESS_TOKEN` y configura preferentemente `MP_WEBHOOK_SECRET`. La aplicación consulta el pago por su ID y exige estado aprobado y referencia del sitio. Comprueba el dominio de `SITE_URL` y que las claves correspondan al mismo entorno.
3. La pasarela dispara el aviso de cobro aunque el comprador cierre el navegador. El estudio y Beth reciben importe, moneda, método, modalidad, saldo, folio y datos disponibles del pagador. El cliente recibe su comprobante si la pasarela proporciona correo válido. Si falta, el aviso interno indica que hay que atenderlo manualmente. La página de regreso y los enlaces por correo nunca originan comprobantes.
4. En `/gracias#briefing` el cliente completa el proyecto y su contacto. El formulario requiere nombre, negocio, teléfono, correo y descripción. El estudio recibe el brief, Beth recibe el mismo aviso y el contacto recibe sus respuestas con folio. Si el correo difiere del pagador, el estudio coteja los folios y la copia del contacto omite los datos del cobro. Un folio escrito en un enlace se muestra solo como referencia indicada.
5. En SPEI se conserva la selección del cotizador y el servidor vuelve a calcular el importe en MXN. El cliente puede adjuntar un comprobante de hasta 3 MiB en PDF, PNG, JPEG o WebP. Solo el equipo recibe el archivo. Mantén la transferencia pendiente en el panel hasta cotejar el abono en el banco. La carga de un archivo nunca acredita el pago. El seguimiento de la transferencia y la actualización del panel son manuales.
6. Si falla el envío al estudio, el formulario conserva los datos para reintentar. Si el estudio ya recibió el brief y falta otra copia, conserva el folio y ofrece reintentar las copias desde la misma página. Un webhook con un fallo de correo devuelve 503 para permitir el reintento del proveedor. Se comparte el envío en curso y se conserva una clave por destinatario, también como Message-ID de Gmail o clave de idempotencia de Resend. Tras cambiar de instancia, comprueba el folio antes de registrar otra venta. Gmail no garantiza la deduplicación entre instancias.

### Retomar el brief

En un equipo personal, «Guardar mi avance aquí» conserva las respuestas por siete días desde la última edición. El cliente puede abrir el enlace de su comprobante, volver a `/gracias#briefing` o usar «Retomar mi brief» en el resumen del cotizador. Usa el mismo navegador, perfil y dominio. Elige un borrador por fecha. Al confirmarlo vuelve al campo y a la posición de edición. El contacto y el proyecto se muestran solo tras esa acción.

El navegador guarda los borradores bajo `bfd-brief-v1:` con el método, la selección SPEI y el folio público cuando está disponible. Excluye las sesiones de pago, importes, estado del pago, datos de la cuenta bancaria y archivos. Al volver con SPEI se recalcula la selección en el servidor y el cliente vuelve a adjuntar el comprobante. Un folio recuperado sirve para cotejo. Solo la consulta al proveedor puede confirmar un pago. La recepción del brief en el estudio borra su borrador, incluso si falta otra copia. Las entradas vencidas se descartan al volver a abrir el formulario.

En dispositivos compartidos, desactiva el guardado antes de escribir o borra el borrador. Quien acceda al mismo perfil del navegador podría recuperarlo. La preferencia de exclusión permanece en el dispositivo. El formulario funciona aunque el navegador bloquee el almacenamiento. No sincroniza borradores entre dispositivos.

### Identidad y contacto

Los correos de cotización, compra y brief comparten la plantilla de `lib/notice.ts` en HTML y texto plano. Los de cliente incorporan el WhatsApp y el correo públicos de `lib/contact-card.ts`. El aviso interno y el comprobante usan contenidos distintos. Las imágenes de marca son recursos estáticos del estudio. No se añaden datos de clientes a sus URLs.

El botón de Stripe usa el archivo Blurple del [kit de marca de Stripe](https://stripe.com/mx/newsroom/information). Mercado Pago utiliza la versión blanca del repositorio, incorporada en `51bd33b`. SPEI identifica el sistema de transferencia con un icono bancario neutral. Los botones respetan la reducción de movimiento del dispositivo y del panel de accesibilidad.
