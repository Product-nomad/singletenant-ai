// How agents find the MCP server before they connect: the Server Card at /mcp/server-card and the AI Catalog at
// /.well-known/ai-catalog.json that lists it. Everything comes from server.json (the MCP registry entry), which also
// sets what the live server says about itself, so the three can't disagree.
// Specs, read 24 Dec 2026: SEP-2127 (Final) and modelcontextprotocol/ext-server-card at 28db12c (schema.ts,
// docs/discovery.md); Agent-Card/ai-catalog at 579333f, v0.9 release candidate. ext-server-card's examples still show
// the catalog as "1.0" with urn:air:<domain>:mcp:<name>. The catalog spec owns that format and reserves "1.0" for its
// final version, so this follows the catalog spec; move specVersion to "1.0" when that is published.
import { SUPPORTED_PROTOCOL_VERSIONS } from '@modelcontextprotocol/server';
import registry from '../server.json' with { type: 'json' };

const { name, version, title, description, websiteUrl, repository, icons, remotes } = registry;

/** What the live server says about itself (serverInfo). */
export const SERVER_INFO = { name, version, title, description, websiteUrl };

// The current protocol, plus the older versions that have this transport (Streamable HTTP dates from 2025-03-26).
export const PROTOCOL_VERSIONS = ['2026-07-28', ...SUPPORTED_PROTOCOL_VERSIONS.filter((v) => v >= '2025-03-26')];

const CARD_TYPE = 'application/mcp-server-card+json';
export const CARD_PATH = '/mcp/server-card';
const CATALOG_PATH = '/.well-known/ai-catalog.json';

const card = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name,
  version,
  title,
  description,
  websiteUrl,
  repository,
  icons,
  remotes: remotes.map((r) => ({ ...r, supportedProtocolVersions: PROTOCOL_VERSIONS })),
};

const catalog = {
  specVersion: '0.9',
  host: { displayName: 'singletenant.ai', identifier: 'singletenant.ai', documentationUrl: websiteUrl },
  entries: [
    {
      identifier: `urn:air:singletenant.ai:${name.split('/')[1]}:mcp`,
      type: CARD_TYPE,
      url: `https://singletenant.ai${CARD_PATH}`,
      displayName: title,
      description,
      version,
    },
  ],
};

const DOCUMENTS = {
  [CARD_PATH]: { type: CARD_TYPE, body: JSON.stringify(card, null, 2) },
  [CATALOG_PATH]: { type: 'application/ai-catalog+json', body: JSON.stringify(catalog, null, 2) },
};

export const isDiscoveryPath = (path) => Object.hasOwn(DOCUMENTS, path);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET',
  'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
  'Access-Control-Expose-Headers': 'ETag',
};

/** @param {Request} request a request for one of the two paths */
export const handleDiscovery = async (request) => {
  const { type, body } = DOCUMENTS[new URL(request.url).pathname];
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: request.method === 'OPTIONS' ? 204 : 405, headers: { ...CORS, Allow: 'GET, HEAD, OPTIONS' } });
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body)));
  const etag = `"${[...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}"`;
  const headers = { ...CORS, 'Cache-Control': 'public, max-age=3600', ETag: etag };
  const known = request.headers.get('If-None-Match');
  if (known === '*' || known?.includes(etag)) return new Response(null, { status: 304, headers });
  return new Response(request.method === 'HEAD' ? null : body, { headers: { ...headers, 'Content-Type': type } });
};
