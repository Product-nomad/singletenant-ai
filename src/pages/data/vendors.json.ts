// /data/vendors.json: the open dataset as JSON (see /data/). Validated against
// its published schema (/data/vendors.schema.json) here, so a contract break
// fails the build instead of shipping.
import { getCollection } from 'astro:content';
import { loadArchives } from '../../lib/change-log.mjs';
import { loadChangelog } from '../../lib/changelog.mjs';
import { datasetJson, datasetRecords } from '../../lib/dataset.mjs';
import { datasetSchema } from '../../schemas/dataset.mjs';

export async function GET() {
  const [latest] = loadChangelog();
  const body = datasetJson(
    datasetRecords(await getCollection('vendors'), loadArchives()),
    latest.date,
  );
  const check = datasetSchema.safeParse(body);
  if (!check.success)
    throw new Error(
      `vendors.json breaks its schema: ${JSON.stringify(check.error.issues.slice(0, 3))}`,
    );
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
