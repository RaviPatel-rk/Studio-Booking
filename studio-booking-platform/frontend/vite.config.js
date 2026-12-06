import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// In development every request to /api is forwarded to the api-gateway,
// so the browser sees one origin and no CORS setup is needed. That also means
// a single tunnel is enough to share the whole stack: the public host serves
// the app and proxies the API, and nothing else has to be exposed.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // `npm run dev:share` loads .env.share, which sets this. Kept off by default
  // so ordinary local dev is unaffected.
  const share = env.VITE_SHARE === 'true';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      // Listen on every interface when sharing, so the tunnel agent and other
      // devices on the network can reach the server.
      host: share ? true : 'localhost',
      // Vite rejects requests whose Host header it does not recognise, which
      // would block every tunnel URL with "Blocked request. This host is not
      // allowed". Named domains rather than `true`, so DNS-rebinding
      // protection still applies to everything else.
      //
      // Deliberately NOT gated behind `share`. When it was, an open tunnel
      // broke the moment anyone ran plain `npm run dev`, and the only symptom
      // was a blocked-host page on a link that had been working. Allowing
      // these names costs nothing in normal dev: they only match if a request
      // actually arrives bearing one of them.
      //
      // ngrok hands out .ngrok-free.dev now; the .app and .io domains are
      // older accounts and reserved names, so all of them stay listed.
      allowedHosts: [
        '.ngrok-free.dev',
        '.ngrok.dev',
        '.ngrok-free.app',
        '.ngrok.app',
        '.ngrok.io',
        '.trycloudflare.com',
        '.loca.lt',
      ],
      // The tunnel exposes 443 only, so the hot-reload socket has to be told
      // where to connect. Without this it tries port 5173 on the public host
      // and fails, leaving console errors and no live reload.
      hmr: share ? { clientPort: 443, protocol: 'wss' } : undefined,
      proxy: {
        '/api': {
          // 8090, not 8080: the gateway was moved because PEMHTTPD-x64 holds
          // 8080 on this machine. A fallback of 8080 silently proxies to
          // Apache and every API call fails with no obvious cause.
          target: env.VITE_GATEWAY_URL || 'http://localhost:8090',
          changeOrigin: true,
        },
      },
    },
  };
});
