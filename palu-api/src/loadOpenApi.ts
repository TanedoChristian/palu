import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

export function loadOpenApiSpec(): Record<string, unknown> {
  const dir = dirname(fileURLToPath(import.meta.url));
  const path = join(dir, 'openapi.json');
  const raw = readFileSync(path, 'utf-8');
  return JSON.parse(raw) as Record<string, unknown>;
}
