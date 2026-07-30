import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [vue(), tailwindcss()],
    server: {
      proxy: {
        '/api/proxy': {
          target: 'https://api.spoonacular.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/proxy/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (env.SPOONACULAR_API_KEY) {
                const url = new URL(proxyReq.path, 'https://api.spoonacular.com');
                url.searchParams.set('apiKey', env.SPOONACULAR_API_KEY);
                proxyReq.path = url.pathname + url.search;
              }
            });
          },
        },
      },
    },
  };
})