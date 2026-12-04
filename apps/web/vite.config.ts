import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: { input: ['index.html', 'desktop.html', 'terminal.html'] },
  },
  plugins: [
    {
      name: 'portfolio-content-security-policy',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content:
                "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'",
            },
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  ],
});
