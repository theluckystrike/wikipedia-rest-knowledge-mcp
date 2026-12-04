// Tool registry shared by stdio and Cloudflare Worker entries.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  InputError,
  REPO,
  getWikipediaSummary,
  getRelatedTopics,
  getOnThisDayEvents,
  getFeaturedWikipediaContent,
  getRandomWikipediaSummary,
} from './core.js';

export const VERSION = '1.0.1';

export const META = {
  alias: 'wikipedia-rest-knowledge',
  metaDescription:
    'Wikipedia REST page summaries, related topics, on-this-day events, and featured articles over MCP.',
  intro:
    'Wikipedia REST page summaries, related topics, on-this-day events, and featured articles powered by Wikimedia REST APIs.',
};

export const TOOL_INFO = [
  {
    name: 'get_wikipedia_summary',
    blurb: 'Retrieve a structured Wikipedia article summary, description, Wikibase QID, coordinates, and canonical URL.',
  },
  {
    name: 'get_related_topics',
    blurb: 'Search and retrieve related Wikipedia articles and concise topic excerpts for any subject.',
  },
  {
    name: 'get_on_this_day_events',
    blurb: 'Fetch historical events, births, deaths, or holidays that occurred on a given calendar month and day.',
  },
  {
    name: 'get_featured_wikipedia_content',
    blurb: 'Retrieve the featured article of the day, top most-read pages, and in-the-news highlights for a date.',
  },
  {
    name: 'get_random_wikipedia_summary',
    blurb: 'Fetch a random Wikipedia article summary with description, extract, and canonical URL.',
  },
];

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

function ok(data) {
  return {
    content: [{ type: 'text', text: `${data.summary}\n\n${JSON.stringify(data, null, 2)}` }],
    structuredContent: data,
  };
}

function fail(e) {
  const msg = e instanceof Error ? e.message : String(e);
  return {
    isError: true,
    content: [{ type: 'text', text: `${e instanceof InputError ? 'Error' : 'Upstream Wikipedia REST API error'}: ${msg}` }],
  };
}

const wrap = (fn) => async (a) => {
  try {
    return ok(await fn(a));
  } catch (e) {
    return fail(e);
  }
};

export function createServer(fetchText) {
  const server = new McpServer({ name: REPO, version: VERSION });

  server.registerTool(
    'get_wikipedia_summary',
    {
      title: 'Get Wikipedia page summary',
      description:
        'Retrieve a structured Wikipedia article summary, short description, Wikibase QID, coordinates, thumbnail, and canonical URL.',
      inputSchema: {
        title: z.string().min(1).describe('Wikipedia article title (e.g. Cloudflare, Quantum_computing, Apollo 11).'),
        lang: z.string().optional().describe('Wikipedia language edition code (default en).'),
      },
      annotations: { title: 'Get Wikipedia page summary', ...RO },
    },
    wrap((a) => getWikipediaSummary(fetchText, a))
  );

  server.registerTool(
    'get_related_topics',
    {
      title: 'Get related Wikipedia topics',
      description:
        'Find related Wikipedia articles and topic briefs matching a subject or keyword query.',
      inputSchema: {
        query: z.string().min(1).describe('Topic, entity, or search query (e.g. Climate reanalysis, Orbital mechanics).'),
        lang: z.string().optional().describe('Wikipedia language edition code (default en).'),
        limit: z.number().int().min(1).max(20).optional().describe('Maximum related articles returned (1 to 20, default 8).'),
      },
      annotations: { title: 'Get related Wikipedia topics', ...RO },
    },
    wrap((a) => getRelatedTopics(fetchText, a))
  );

  server.registerTool(
    'get_on_this_day_events',
    {
      title: 'Get On This Day historical events',
      description:
        'Fetch historical events, births, deaths, holidays, or selected highlights for a calendar month and day.',
      inputSchema: {
        month: z.number().int().min(1).max(12).describe('Calendar month (1 to 12).'),
        day: z.number().int().min(1).max(31).describe('Calendar day (1 to 31).'),
        type: z.enum(['events', 'births', 'deaths', 'holidays', 'selected']).optional().describe('Feed category (default events).'),
        limit: z.number().int().min(1).max(25).optional().describe('Maximum entries returned (default 10).'),
        lang: z.string().optional().describe('Wikipedia language edition code (default en).'),
      },
      annotations: { title: 'Get On This Day historical events', ...RO },
    },
    wrap((a) => getOnThisDayEvents(fetchText, a))
  );

  server.registerTool(
    'get_featured_wikipedia_content',
    {
      title: 'Get Wikipedia featured content',
      description:
        'Retrieve the featured article of the day, top most-read pages, and in-the-news highlights for a specified date.',
      inputSchema: {
        year: z.number().int().min(2015).max(2030).describe('Four-digit year (e.g. 2025).'),
        month: z.number().int().min(1).max(12).describe('Calendar month (1 to 12).'),
        day: z.number().int().min(1).max(31).describe('Calendar day (1 to 31).'),
        lang: z.string().optional().describe('Wikipedia language edition code (default en).'),
      },
      annotations: { title: 'Get Wikipedia featured content', ...RO },
    },
    wrap((a) => getFeaturedWikipediaContent(fetchText, a))
  );

  server.registerTool(
    'get_random_wikipedia_summary',
    {
      title: 'Get random Wikipedia summary',
      description:
        'Fetch a random Wikipedia article summary with short description, extract, and canonical URL.',
      inputSchema: {
        lang: z.string().optional().describe('Wikipedia language edition code (default en).'),
      },
      annotations: { title: 'Get random Wikipedia summary', ...RO },
    },
    wrap((a) => getRandomWikipediaSummary(fetchText, a))
  );

  return server;
}
