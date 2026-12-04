# wikipedia-rest-knowledge-mcp

Wikipedia REST page summaries, related topics, on-this-day events, and featured articles over Model Context Protocol (MCP). Knowledge ops teams, editorial researchers, entity enrichment pipelines, and AI agents can query Wikimedia REST endpoints with zero API keys and zero sign-up. It connects right away.

## Hosted endpoint

Point any Streamable HTTP MCP client at the free hosted Cloudflare Worker endpoint.

```text
https://wikipedia-rest-knowledge-mcp.lipmichal.workers.dev/mcp
```

## Available tools

| Tool | Purpose |
| --- | --- |
| `get_wikipedia_summary` | Retrieve a structured article summary, description, Wikibase QID, coordinates, and canonical URL |
| `get_related_topics` | Search and retrieve related Wikipedia articles and concise topic excerpts for any subject |
| `get_on_this_day_events` | Fetch historical events, births, deaths, or holidays for any calendar month and day |
| `get_featured_wikipedia_content` | Retrieve the featured article of the day, top most-read pages, and news highlights |
| `get_random_wikipedia_summary` | Fetch a random Wikipedia article summary with description, extract, and canonical URL |

## Client configuration

Add the remote URL to Claude Desktop, Cursor, or VS Code MCP settings.

```json
{
  "mcpServers": {
    "wikipedia-rest-knowledge": {
      "url": "https://wikipedia-rest-knowledge-mcp.lipmichal.workers.dev/mcp"
    }
  }
}
```

## Run locally over stdio

You can also run the server locally on Node 20 or newer over stdio.

```bash
npm install
npm start
```

## Compliance and reliability

Every upstream request queries `en.wikipedia.org/api/rest_v1` and `en.wikipedia.org/w/rest.php/v1` with a compliant Wikimedia `User-Agent` and `Api-User-Agent` header (`mcpstamp-wikipedia-rest/1.0 (https://www.mcpstamp.com; hello@mcpstamp.com)`) and automatic retry on transient 5xx or network errors. Cloudflare edge caching applies only to HTTP 2xx responses, so upstream faults don't linger in cache. All five tools declare read-only, non-destructive, idempotent, open-world annotations, and the Worker negotiates newer protocol versions down to the SDK version cleanly.

## More MCP servers and readiness check

This server belongs to the public MCP directory maintained by MCPStamp and Zovo.

- [Free live-data MCP directory](https://www.mcpstamp.com/free-servers/) with hosted keyless endpoints and client setup guides.
- [Free MCP readiness checker](https://www.mcpstamp.com/check/) to score any MCP server for Claude, ChatGPT, and registry submission.
- [MCP Readiness Audit ($490)](https://www.mcpstamp.com/services/#audit) for teams shipping a production server who want a hands-on security, schema, and store review.
- [Zovo Pro MCP Bundle ($39 one-time)](https://mcp.zovo.one/buy/bundle?src=gh.wikipedia-rest-knowledge-mcp) with hosted commercial servers and priority endpoints.
