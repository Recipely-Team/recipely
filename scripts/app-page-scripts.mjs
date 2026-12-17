import fs from 'node:fs';
import path from 'node:path';

/** Every exported HTML page that runs the app: its file, its HTML and the bundle scripts it loads. */
export const appPages = (dist) =>
  fs
    .readdirSync(dist, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.html'))
    .map((file) => {
      const html = fs.readFileSync(path.join(dist, file), 'utf8');
      return { file, html, scripts: [...html.matchAll(/<script[^>]*\ssrc="(\/_expo\/static\/js\/[^"]+)"/g)].map((match) => match[1]) };
    })
    .filter((page) => page.scripts.length > 0);
