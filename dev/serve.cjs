// Starts a private dev server on a free port for as long as a script needs it.
module.exports = async function serve() {
  if (process.env.URL) return { url: process.env.URL.replace(/\/$/, ''), close: async () => {} };
  const { createServer } = await import('vite');
  const s = await createServer({ root: require('node:path').join(__dirname, '..'), logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, watch: null, fs: { strict: false } } });
  await s.listen();
  return { url: `http://localhost:${s.httpServer.address().port}`, close: () => s.close() };
};
