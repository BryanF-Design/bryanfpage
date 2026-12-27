# BryanF SEO Automation

Auditorías de Google para [BryanF Design](https://www.bryanfdesign.com).

## Que contiene

- `config.example.json`: configuracion esperada sin secretos.
- `keyword-map.json`: mapa inicial de keywords y paginas objetivo.
- `url-map.json`: rutas comerciales y legales importantes.
- `internal-link-map.json`: enlaces internos sugeridos.
- `AUTOMATION.md`: configuracion de la tarea programada de Codex.
- `ENV_LOCAL_SETUP.md`: variables locales requeridas y de donde obtenerlas.
- `google-cloud-setup.md`: resumen tecnico sin secretos de Google Cloud, GSC y GA4.
- `reports/WEEKLY_REPORT_TEMPLATE.md`: formato de reporte semanal.

## Como usarlo

1. Revisa `SEO_SETUP_TODO.md`.
2. Configura variables reales en `.env.local`, no en el repo.
3. Corre build/lint antes de publicar.
4. Valida Google con `npm run seo:google-smoke`.
5. Usa GSC/GA4 solo cuando las APIs respondan correctamente.
6. Genera un reporte semanal y convierte solo las oportunidades validadas en cambios.

## Estado Google

- Search Console usa la propiedad de dominio `sc-domain:bryanfdesign.com`. Los informes solo incluyen las páginas de `https://www.bryanfdesign.com/`.
- GA4 usa la etiqueta `G-4GLGP6X573`. El diagnóstico cuenta eventos `page_view` del host exacto durante los siete días completos anteriores.
- Service account: creada, pero las llaves JSON estan bloqueadas por politica de organizacion.
- Tarea Codex: activa y configurada para correr localmente los lunes a las 9:00 AM.

## Comandos

```bash
npm run seo:google-smoke
```

El comando requiere OAuth local y solo consulta datos. Comprueba el acceso, la propiedad, el sitemap enviado y las métricas del sitio. Un error de acceso, un sitemap ausente o con errores producen un código de salida distinto de cero. `ok` describe las consultas. Comprueba también `sitemap.pending`, la última descarga y `trafficObserved`. Cero visitas no implica un error de acceso. La inspección individual de URLs en Search Console confirma la indexación.

## Reglas

- No inventar metricas, rankings, resultados ni credenciales.
- No publicar contenido sin revision humana si contiene claims comerciales nuevos.
- No crear paginas por keyword si la intencion ya esta cubierta.
- Priorizar paginas comerciales, metadata, schema, sitemap, interlinking y medicion.
