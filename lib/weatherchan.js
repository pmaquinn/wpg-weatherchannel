const Weather = require('ec-weather-js');
const { provinces } = require('./profile');

const BASE_URL = 'https://dd.weather.gc.ca/today/citypage_weather';

const listings = new Map();

// The library leaves attributed elements as {value, ...attrs} and plain ones as bare strings
const val = (x) => {
  if (Array.isArray(x)) x = x[0];
  return x && typeof x === 'object' ? x.value : x;
};
const str = (x) => {
  const v = val(x);
  return v === undefined || v === null || v === '' ? null : String(v);
};
const num = (x) => {
  const n = parseFloat(val(x));
  return Number.isFinite(n) ? n : null;
};

async function getText(url, ms = 15000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'Mozilla/5.0 WpgWeatherChan/2.0.9', Accept: '*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// One directory listing per province/hour per refresh, shared by concurrent requests
function listing(prov, hour) {
  const key = `${prov}/${hour}`;
  if (!listings.has(key)) {
    const p = getText(`${BASE_URL}/${prov}/${hour}/`);
    p.catch(() => listings.delete(key));
    listings.set(key, p);
  }
  return listings.get(key);
}

async function fetchStationXML(prov, code) {
  const re = new RegExp(`href="([^"]*_MSC_CitypageWeather_${code}_en\\.xml)"`, 'gi');
  for (let back = 0; back < 3; back++) {
    const hour = String(new Date(Date.now() - back * 3600e3).getUTCHours()).padStart(2, '0');
    let html;
    try { html = await listing(prov, hour); } catch { continue; }
    const files = [...html.matchAll(re)].map((m) => m[1]).sort();
    if (files.length) return getText(`${BASE_URL}/${prov}/${hour}/${files.at(-1)}`);
  }
  throw new Error(`No citypage XML found for ${prov}/${code}`);
}

function summarize(w) {
  const c = w.current ?? {};
  const weekly = [...w.weekly];
  const temps = weekly.slice(0, 2).flatMap((f) => [].concat(f.temperatures?.temperature ?? []));
  const normals = [].concat(w.all.regionalNormals?.temperature ?? []);
  const byClass = (list, cls) => str(list.find((t) => t?.class === cls));

  let tonight = false;
  const periods = weekly.slice(0, 7).map((f, i) => {
    let label = f.day.toUpperCase();
    if (f.day.endsWith('night') && !tonight) { label = 'TONIGHT'; tonight = true; }
    else if (i === 0) label = 'TODAY';
    return { label, text: str(f.textSummary) ?? '' };
  });

  const parseUtc = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12) || 0)).toISOString();
  const hourly = [...w.hourly]
    .filter((_, i) => i % 2 === 0)
    .slice(0, 7)
    .map((h) => ({ utc: parseUtc(String(h.hour)), temp: str(h.temperature), condition: str(h.condition) ?? '' }));

  return {
    temp: str(c.temperature),
    condition: str(c.condition) ?? '',
    humidity: str(c.relativeHumidity),
    pressure: str(c.pressure),
    tendency: c.pressure?.tendency ?? '',
    dewpoint: str(c.dewpoint),
    visibility: str(c.visibility),
    windChill: str(c.windChill),
    humidex: str(c.humidex),
    windDir: str(c.wind?.direction),
    windSpeed: str(c.wind?.speed),
    high: byClass(temps, 'high'),
    low: byClass(temps, 'low'),
    normalHigh: byClass(normals, 'high'),
    normalLow: byClass(normals, 'low'),
    pop: str(weekly[0]?.abbreviatedForecast?.pop),
    uv: num(weekly.map((f) => f.uv?.index).find(Boolean)),
    periods,
    hourly,
  };
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (i < items.length) {
      const n = i++;
      out[n] = await fn(items[n]).catch((e) => { console.error('[weatherchan]', items[n], e.message); return null; });
    }
  }));
  return out;
}

async function fetchYesterday({ tz, climateStation }) {
  if (!climateStation) return null;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const date = d.toISOString().slice(0, 10);
  const url = `https://api.weather.gc.ca/collections/climate-daily/items?f=json&CLIMATE_IDENTIFIER=${climateStation}&LOCAL_DATE=${date}&limit=1`;
  const p = JSON.parse(await getText(url)).features?.[0]?.properties;
  if (!p) return null;
  return { high: p.MAX_TEMPERATURE, low: p.MIN_TEMPERATURE, precip: p.TOTAL_PRECIPITATION };
}

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&');
const plain = (s) => decode(decode(s.replace(/<!\[CDATA\[|\]\]>/g, '')).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

async function fetchNews(url) {
  const xml = await getText(url);
  return [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)]
    .slice(0, 20)
    .map((m) => plain(m[0].match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? ''))
    .filter(Boolean);
}

// Every site shown anywhere on the pages: home, the three city pages and the precipitation list
function stationCodes(p) {
  return [...new Set([p.home.code, ...p.pages.flat().map(([, code]) => code), ...p.precip.map(([, code]) => code)])];
}

// Fetches everything the page shows. Throws if the home station or too many others are missing,
// so a bad run never replaces the last good deployment.
async function fetchSnapshot(p) {
  listings.clear();
  const codes = stationCodes(p);
  const loadStation = async (code) => summarize(new Weather(await fetchStationXML(provinces[code], code)));
  const results = await mapLimit(codes, 3, (code) => loadStation(code).catch(() => loadStation(code)));
  const [yesterday, news] = await Promise.all([
    fetchYesterday(p).catch((e) => { console.error('yesterday failed:', e.message); return null; }),
    fetchNews(p.newsUrl).catch((e) => { console.error('news failed:', e.message); return null; }),
  ]);
  const cities = {};
  codes.forEach((code, i) => { cities[code] = results[i]; });
  const missing = codes.filter((code) => !cities[code]);
  if (!cities[p.home.code]) throw new Error(`${p.home.label} data unavailable`);
  if (missing.length > 5) throw new Error(`Too many stations failed: ${missing.join(', ')}`);
  if (missing.length) console.error('missing stations:', missing.join(', '));
  return { updated: new Date().toISOString(), profile: p, cities, yesterday, news: news ?? [] };
}

module.exports = { fetchSnapshot };