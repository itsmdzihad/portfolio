import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Compile the public design into a separate asset. Never apply its global rules to Studio.
export const dynamic = 'force-static';
export async function GET() {
  const css = await readFile(join(process.cwd(), 'app/design.css'), 'utf8');
  return new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
}
