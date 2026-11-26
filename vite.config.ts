import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';

// Только в dev: кнопка «Сохранить мои числа» пишет числа движения в src/data/movement.json.
function saveMovement(): Plugin {
  return {
    name: 'ashborn-save-movement',
    configureServer(server) {
      server.middlewares.use('/__save/movement', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end('POST only'); return; }
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          try {
            const cur = JSON.parse(fs.readFileSync('src/data/movement.json', 'utf8'));
            const inc = JSON.parse(body);
            for (const k of Object.keys(cur)) if (typeof inc[k] === 'number' && Number.isFinite(inc[k])) cur[k] = inc[k];
            fs.writeFileSync('src/data/movement.json', JSON.stringify(cur, null, 2) + '\n');
            res.end('ok');
          } catch (e) { res.statusCode = 400; res.end(String(e)); }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [saveMovement()],
});
