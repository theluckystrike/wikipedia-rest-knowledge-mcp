// Core Wikipedia REST v1 & MediaWiki Search REST API domain functions.
export const REPO = 'wikipedia-rest-knowledge-mcp';
export const BASE_URL = 'https://en.wikipedia.org/api/rest_v1';
export const BUNDLE_URL = `https://mcp.zovo.one/buy/bundle?src=gh.${REPO}`;
export const CHECK_URL = 'https://www.mcpstamp.com/check/';
export const SERVICES_URL = 'https://www.mcpstamp.com/services/#audit';
export const FREE_SERVERS_URL = 'https://www.mcpstamp.com/free-servers/';

export class InputError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'InputError';
  }
}

function validateLang(lang) {
  const l = (lang || 'en').trim().toLowerCase();
  if (!/^[a-z]{2,3}(-[a-z]{2,4})?$/.test(l)) {
    throw new InputError('lang must be a valid Wikipedia language code such as en, de, fr, es, or ja');
  }
  return l;
}

const pad2 = (n) => String(n).padStart(2, '0');

function mapSummary(d) {
  return {
    title: d.title ?? null,
    description: d.description ?? null,
    extract: d.extract ?? null,
    wikibase_item: d.wikibase_item ?? null,
    page_id: d.pageid ?? null,
    coordinates: d.coordinates ? { lat: d.coordinates.lat, lon: d.coordinates.lon } : null,
    thumbnail_url: d.thumbnail?.source ?? null,
    canonical_url: d.content_urls?.desktop?.page ?? null,
    timestamp: d.timestamp ?? null,
  };
}

export async function getWikipediaSummary(fetchText, args) {
  const title = args.title?.trim();
  if (!title) throw new InputError('title is required');
  const lang = validateLang(args.lang);
  const slug = encodeURIComponent(title.replace(/\s+/g, '_'));
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${slug}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 600 }));
  const page = mapSummary(data);
  return {
    summary: `${page.title}${page.description ? ` (${page.description})` : ''}: ${(page.extract || '').slice(0, 220)}`,
    source: url,
    lang,
    page,
  };
}

export async function getRelatedTopics(fetchText, args) {
  const query = args.query?.trim();
  if (!query) throw new InputError('query is required');
  const lang = validateLang(args.lang);
  const limit = Math.min(Math.max(args.limit ?? 8, 1), 20);
  const qs = new URLSearchParams({ q: query, limit: String(limit) });
  const url = `https://${lang}.wikipedia.org/w/rest.php/v1/search/page?${qs.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 600 }));
  const topics = (data.pages || []).map((p) => ({
    id: p.id,
    key: p.key,
    title: p.title,
    description: p.description ?? null,
    excerpt: p.excerpt ? p.excerpt.replace(/<[^>]+>/g, '') : null,
    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.key)}`,
  }));
  return {
    summary: `Found ${topics.length} related Wikipedia topics for "${query}" (${lang}).`,
    source: url,
    lang,
    query,
    count: topics.length,
    topics,
  };
}

export async function getOnThisDayEvents(fetchText, args) {
  const month = args.month;
  const day = args.day;
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new InputError('month must be an integer between 1 and 12');
  }
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new InputError('day must be an integer between 1 and 31');
  }
  const type = args.type || 'events';
  if (!['events', 'births', 'deaths', 'holidays', 'selected'].includes(type)) {
    throw new InputError('type must be one of events, births, deaths, holidays, selected');
  }
  const lang = validateLang(args.lang);
  const limit = Math.min(Math.max(args.limit ?? 10, 1), 25);
  const url = `https://${lang}.wikipedia.org/api/rest_v1/feed/onthisday/${type}/${pad2(month)}/${pad2(day)}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 3600 }));
  const items = (data[type] || []).slice(0, limit).map((e) => ({
    year: e.year ?? null,
    text: e.text,
    primary_article: e.pages?.[0]?.title ?? null,
    primary_url: e.pages?.[0]?.content_urls?.desktop?.page ?? null,
  }));
  return {
    summary: `Wikipedia On This Day (${pad2(month)}-${pad2(day)}, ${type}): returned ${items.length} entries.`,
    source: url,
    lang,
    month,
    day,
    type,
    count: items.length,
    entries: items,
  };
}

export async function getFeaturedWikipediaContent(fetchText, args) {
  const year = args.year;
  const month = args.month;
  const day = args.day;
  if (!Number.isInteger(year) || year < 2015 || year > 2030) {
    throw new InputError('year must be an integer between 2015 and 2030');
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new InputError('month must be an integer between 1 and 12');
  }
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new InputError('day must be an integer between 1 and 31');
  }
  const lang = validateLang(args.lang);
  const url = `https://${lang}.wikipedia.org/api/rest_v1/feed/featured/${year}/${pad2(month)}/${pad2(day)}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 3600 }));
  const tfa = data.tfa ? mapSummary(data.tfa) : null;
  const mostread = (data.mostread?.articles || []).slice(0, 8).map((a) => ({
    rank: a.rank ?? null,
    title: a.normalizedtitle || a.title,
    views: a.views ?? null,
    description: a.description ?? null,
    url: a.content_urls?.desktop?.page ?? null,
  }));
  const news = (data.news || []).slice(0, 5).map((n) => ({
    story: n.story ? n.story.replace(/<[^>]+>/g, '') : null,
  }));

  return {
    summary: `Wikipedia Featured (${year}-${pad2(month)}-${pad2(day)}, ${lang}): TFA "${tfa?.title ?? 'n/a'}", ${mostread.length} trending articles, ${news.length} news items.`,
    source: url,
    lang,
    date: `${year}-${pad2(month)}-${pad2(day)}`,
    featured_article: tfa,
    most_read: mostread,
    in_the_news: news,
  };
}

export async function getRandomWikipediaSummary(fetchText, args = {}) {
  const lang = validateLang(args.lang);
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/random/summary`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 60 }));
  const page = mapSummary(data);
  return {
    summary: `Random Wikipedia article (${lang}): ${page.title}${page.description ? ` (${page.description})` : ''}.`,
    source: url,
    lang,
    page,
  };
}
