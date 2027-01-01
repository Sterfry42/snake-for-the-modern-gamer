#!/usr/bin/env node
// Fetch one random Wikipedia article summary and print it as JSON.
// No dependencies; requires Node >= 22 (global fetch).
// Usage: node fetch-random-article.mjs

const response = await fetch(
  'https://en.wikipedia.org/api/rest_v1/page/random/summary',
  {
    headers: {
      'User-Agent': 'SnakeForTheModernGamer/1.0 (random-wikipedia-feature skill)',
    },
  },
);

if (!response.ok) {
  console.error(`Wikipedia API returned HTTP ${response.status}`);
  process.exit(1);
}

const data = await response.json();

console.log(
  JSON.stringify(
    {
      title: data.title,
      description: data.description ?? null,
      extract: data.extract ?? null,
      url: data.content_urls?.desktop?.page ?? null,
      thumbnail: data.thumbnail?.source ?? null,
    },
    null,
    2,
  ),
);
