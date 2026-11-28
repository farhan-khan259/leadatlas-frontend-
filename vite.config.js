import { defineConfig } from 'vite';
export default defineConfig({
  esbuild:{jsx:'automatic'},
  server:{host:'127.0.0.1',proxy:{'/api':{target:process.env.LEADATLAS_API || 'http://127.0.0.1:3200'}}}
});
