import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const envFiles = [".env.local", ".env"];

function parseEnvValue(raw) {
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return value.replace(/\\n/g, "\n");
}

function loadEnv() {
  const env = { ...process.env };

  for (const file of envFiles) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath)) continue;

    const text = fs.readFileSync(filePath, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = parseEnvValue(trimmed.slice(eq + 1));
      if (!(key in env)) env[key] = value;
    }
  }

  return env;
}

function isoDateDaysAgo(daysAgo) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function required(env, keys) {
  const missing = keys.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(", ")}`);
  }
}

async function getAccessToken(env) {
  required(env, [
    "GOOGLE_OAUTH_CLIENT_ID",
    "GOOGLE_OAUTH_CLIENT_SECRET",
    "GOOGLE_OAUTH_REFRESH_TOKEN",
  ]);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_OAUTH_CLIENT_ID,
      client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET,
      refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(`OAuth refresh failed (HTTP ${response.status})`);
  }

  return data.access_token;
}

async function readSearchConsole(env, headers, site) {
  const root = "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(env.GSC_SITE_URL);
  const startDate = isoDateDaysAgo(30);
  const endDate = isoDateDaysAgo(3);
  const [property, maps, traffic] = await Promise.all([
    fetch(root, { headers }),
    fetch(root + "/sitemaps", { headers }),
    fetch(root + "/searchAnalytics/query", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensionFilterGroups: [{ filters: [{
          dimension: "page",
          operator: "includingRegex",
          expression: "^" + site.href.replaceAll(".", "\\."),
        }] }],
      }),
    }),
  ]);
  const info = await property.json();
  const sitemap = (await maps.json()).sitemap?.find(entry => entry.path === site.href + "sitemap.xml");
  const totals = (await traffic.json()).rows?.[0];
  const siteFound = property.ok && info.siteUrl === env.GSC_SITE_URL && info.permissionLevel !== "siteUnverifiedUser";
  return {
    ok: Boolean(siteFound && maps.ok && sitemap && Number(sitemap.errors ?? 0) === 0 && traffic.ok),
    siteFound,
    sitesStatus: property.status,
    permissionLevel: info.permissionLevel ?? null,
    sitemapStatus: maps.status,
    sitemap: sitemap ? {
      pending: sitemap.isPending ?? false,
      downloaded: sitemap.lastDownloaded ?? null,
      errors: Number(sitemap.errors ?? 0),
      warnings: Number(sitemap.warnings ?? 0),
      submitted: sitemap.contents?.find(row => row.type === "web")?.submitted ?? null,
    } : null,
    queryStatus: traffic.status,
    dateRange: { startDate, endDate },
    impressions: traffic.ok ? totals?.impressions ?? 0 : null,
    clicks: traffic.ok ? totals?.clicks ?? 0 : null,
  };
}

async function readGa4(env, headers, site) {
  const response = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${env.GA4_PROPERTY_ID}:runReport`,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        dateRanges: [{ startDate: "7daysAgo", endDate: "yesterday" }],
        dimensionFilter: {
          andGroup: { expressions: [
            { filter: { fieldName: "hostName", stringFilter: { matchType: "EXACT", value: site.hostname } } },
            { filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: "page_view" } } },
          ] },
        },
        metrics: [{ name: "eventCount" }],
      }),
    },
  );
  const data = await response.json();
  const views = Number(data.rows?.[0]?.metricValues?.[0]?.value ?? 0);
  return {
    ok: response.ok,
    status: response.status,
    hostName: site.hostname,
    pageViewsLast7Days: response.ok ? views : null,
    trafficObserved: response.ok && views > 0,
  };
}

async function main() {
  const env = loadEnv();
  const authMode = env.GOOGLE_AUTH_MODE || "oauth";

  if (authMode !== "oauth") {
    throw new Error(`Unsupported GOOGLE_AUTH_MODE for this script: ${authMode}`);
  }

  required(env, ["SITE_URL", "GSC_SITE_URL", "GA4_PROPERTY_ID"]);
  const site = new URL(env.SITE_URL);
  if (site.href !== "https://www.bryanfdesign.com/" || env.GSC_SITE_URL !== "sc-domain:bryanfdesign.com") {
    throw new Error("Usa SITE_URL=https://www.bryanfdesign.com y GSC_SITE_URL=sc-domain:bryanfdesign.com");
  }
  if (!/^\d+$/.test(env.GA4_PROPERTY_ID)) throw new Error("GA4_PROPERTY_ID debe ser numérico");
  const accessToken = await getAccessToken(env);
  const headers = { Authorization: `Bearer ${accessToken}` };

  const [searchConsole, ga4] = await Promise.all([
    readSearchConsole(env, headers, site),
    readGa4(env, headers, site),
  ]);

  const result = {
    ok: searchConsole.ok && ga4.ok,
    checkedAt: new Date().toISOString(),
    authMode,
    siteUrl: env.SITE_URL || null,
    gscSiteUrl: env.GSC_SITE_URL || null,
    ga4PropertyId: env.GA4_PROPERTY_ID || null,
    searchConsole,
    ga4,
  };

  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        message: error.message,
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
});
