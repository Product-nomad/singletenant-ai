// /data/vendors.schema.json: JSON Schema (2020-12) for /data/vendors.json,
// generated from src/schemas/dataset.mjs. Additive changes only.
import { datasetJsonSchema } from '../../schemas/dataset.mjs';

export function GET() {
  return new Response(`${JSON.stringify(datasetJsonSchema(), null, 2)}\n`, {
    headers: { 'Content-Type': 'application/schema+json; charset=utf-8' },
  });
}
