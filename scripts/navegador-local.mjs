import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

// WebKit exige HTTPS incluso para los recursos de 127.0.0.1 si la página usa
// upgrade-insecure-requests. Se conserva la política y se sirven los mismos
// archivos del Next local mediante Playwright, sin tocar configuración del sitio.
export function localTest(port) {
  assert(Number.isInteger(port) && port > 0 && port < 65536);
  const useWebKit = process.env.BFD_ENGINE === "webkit";
  const local = "http://127.0.0.1:" + port;
  const origin = useWebKit ? "https://127.0.0.1:" + port : local;
  const launchChromium = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  return {
    origin,
    launchChromium,
    async launch() {
      const browser = useWebKit ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH || undefined })
        : await launchChromium();
      console.log(browser.browserType().name(), browser.version());
      return browser;
    },
    async asset(route) {
      const request = route.request();
      const url = new URL(request.url());
      assert.equal(url.origin, origin);
      assert.equal(request.method(), "GET");
      assert(!url.pathname.startsWith("/api/"));
      if (!useWebKit) return route.continue();
      const response = await route.fetch({ url: local + url.pathname + url.search, maxRedirects: 0 });
      return route.fulfill({ response });
    },
  };
}
