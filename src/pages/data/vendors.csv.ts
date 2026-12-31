// /data/vendors.csv: the open dataset as CSV, one row per vendor (see /data/).
import { datasetRecords, toCsv } from '../../lib/dataset.mjs';
import { getVendors } from '../../lib/vendors';

export async function GET() {
  return new Response(toCsv(datasetRecords(await getVendors())), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
