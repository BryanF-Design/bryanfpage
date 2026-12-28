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
```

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
