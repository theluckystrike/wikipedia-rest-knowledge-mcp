import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InputError,
  getWikipediaSummary,
  getRelatedTopics,
  getOnThisDayEvents,
  getFeaturedWikipediaContent,
  getRandomWikipediaSummary,
} from '../src/core.js';
import worker from '../src/worker.js';

const mockFetch = async (url) => {
  if (url.includes('/search/page')) {
    return JSON.stringify({
      pages: [
        {
          id: 101,
          key: 'Cloudflare_Workers',
          title: 'Cloudflare Workers',
          description: 'Serverless edge compute platform',
          excerpt: 'Edge compute platform built on <b>V8</b>.',
        },
      ],
    });
  }
  if (url.includes('/feed/onthisday/')) {
    return JSON.stringify({
      events: [
        {
          year: 1969,
          text: 'Apollo 11 lands on the Moon.',
          pages: [{ title: 'Apollo 11', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Apollo_11' } } }],
        },
      ],
    });
  }
  if (url.includes('/feed/featured/')) {
    return JSON.stringify({
      tfa: {
        title: 'Apollo 11',
        description: 'Spaceflight that first landed humans on the Moon',
        extract: 'Apollo 11 was the American spaceflight.',
        wikibase_item: 'Q43653',
      },
      mostread: {
        articles: [{ rank: 1, normalizedtitle: 'Apollo 11', views: 50000, description: 'Moon landing' }],
      },
      news: [{ story: '<b>Spaceflight</b> milestone reached.' }],
    });
  }
  return JSON.stringify({
    title: 'Cloudflare',
    description: 'American cloud infrastructure company',
    extract: 'Cloudflare, Inc. is an American company providing CDN and edge security services.',
    wikibase_item: 'Q4778915',
    pageid: 32760230,
    content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Cloudflare' } },
  });
};

test('getWikipediaSummary returns structured summary and QID', async () => {
  const res = await getWikipediaSummary(mockFetch, { title: 'Cloudflare' });
  assert.equal(res.page.wikibase_item, 'Q4778915');
  assert.equal(res.page.title, 'Cloudflare');
});

test('getWikipediaSummary rejects empty title', async () => {
  await assert.rejects(() => getWikipediaSummary(mockFetch, { title: '   ' }), InputError);
});

test('getRelatedTopics strips HTML tags from excerpt', async () => {
  const res = await getRelatedTopics(mockFetch, { query: 'Cloudflare' });
  assert.equal(res.count, 1);
  assert.equal(res.topics[0].excerpt, 'Edge compute platform built on V8.');
});

test('getOnThisDayEvents returns historical entries', async () => {
  const res = await getOnThisDayEvents(mockFetch, { month: 7, day: 20, type: 'events' });
  assert.equal(res.entries[0].year, 1969);
});

test('getFeaturedWikipediaContent returns TFA and most read', async () => {
  const res = await getFeaturedWikipediaContent(mockFetch, { year: 2025, month: 7, day: 20 });
  assert.equal(res.featured_article.title, 'Apollo 11');
  assert.equal(res.most_read.length, 1);
});

test('getRandomWikipediaSummary returns article summary', async () => {
  const res = await getRandomWikipediaSummary(mockFetch, { lang: 'en' });
  assert.equal(res.page.title, 'Cloudflare');
});

test('worker responds on /health and /mcp tools/list', async () => {
  const health = await worker.fetch(new Request('https://example.workers.dev/health'));
  assert.equal(health.status, 200);
  const req = new Request('https://example.workers.dev/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  const res = await worker.fetch(req);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.result.tools.length, 5);
  for (const t of body.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.destructiveHint, false);
  }
});
