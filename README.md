# BryanF Design

Sitio de BryanF Design: portafolio, servicios, cotizador con pago en línea, asesora con IA (Lumina), CV jugable y tarjeta digital. Se despliega en Vercel desde GitHub.

## Ejecutarlo

Requiere Node 18.17 o posterior.

```bash
npm ci
```

```bash
npm run dev
```

Abre `http://localhost:3000`. Para revisar la versión de producción:

```bash
npm run build
```

```bash
npm run start
```

El sitio se puede ver completo sin variables de entorno. Sin ellas no responden los pagos, los correos, Lumina ni Google Wallet; cada pantalla avisa que no se pudo y dice cómo seguir.

## Cómo está organizado

- Next.js 14 (App Router), React 18, TypeScript y Tailwind.
- `app/`: rutas, metadatos, `sitemap.ts`, `robots.ts` y las funciones de `app/api/`.
- `app/globals.css`: paleta, tipografía y piezas básicas (botón, enlace, bandas). `app/shell.css`: encabezado, menú, barra inferior, portada, intro y chat. `app/home.css` y `app/pages.css`: secciones.
- `components/sections/`: secciones del inicio y compartidas. `components/pages/`: páginas internas. `components/seo/`: landings de servicio. `components/cv/`: CV jugable.
- `lib/i18n/dictionaries/`: textos en 7 idiomas. `es.ts` manda: si falta una clave en otro idioma, TypeScript no compila.
- `lib/seo/service-pages.ts`: contenido de las landings, solo en español.
- `lib/legal.tsx`: aviso de privacidad y términos, literales. No se editan sin aprobación.
- `lib/catalog.ts`, `lib/quote.ts` y `lib/currency.ts`: precios y cálculo. El servidor recalcula el total con ellos antes de cobrar.
- `lib/projects.ts` y `lib/showcase.ts`: proyectos del portafolio y casos.
- `docs/rediseno-matriz.md`: decisiones, matriz de rutas, pruebas y pendientes del rediseño.

## Variables de entorno

Se configuran en Vercel, en Project Settings > Environment Variables. No subas `.env` al repositorio.

| Para | Variables |
| --- | --- |
| Pagos | `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` |
| Lumina | `OPENAI_API_KEY` |
| Correo | `RESEND_API_KEY`, `MAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_SENDER_EMAIL`, `GOOGLE_NOTIFICATION_EMAIL` |
| Google Wallet | `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SERVICE_ACCOUNT` |
| Dirección y tipo de cambio | `SITE_URL`, `NEXT_PUBLIC_SITE_URL`, `USD_MXN_RATE`, `NEXT_PUBLIC_USD_MXN_RATE` |
