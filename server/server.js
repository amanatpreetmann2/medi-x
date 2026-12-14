import app, { ensureInitialized } from './app.js';

const PORT = process.env.PORT || 5050;

async function startServer() {
  await ensureInitialized();
  app.listen(PORT, () => {
    console.log(`[Server] Medix Healthcare API listening on http://localhost:${PORT}`);
  });
}

startServer();
