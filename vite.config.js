import { defineConfig } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import site from './site.config.js';
import { themes } from './src/themes.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

if (!site.companyName?.trim()) throw new Error('Укажите companyName в site.config.js');
if (!Object.hasOwn(themes, site.theme)) throw new Error('Проверьте theme в site.config.js');
if (!/^https?:$/.test(new URL(site.telegramUrl).protocol)) throw new Error('Проверьте telegramUrl в site.config.js');

export default defineConfig({
  plugins: [{
    name: 'site-settings',
    configureServer(server) {
      // Только локальный dev-сервер. В папку dist обработчик не попадает.
      server.middlewares.use('/__theme', async (request, response) => {
        const origin = request.headers.origin;
        const host = request.headers.host;
        const allowedOrigin = `http://${host}`;
        if (request.method !== 'POST' || origin !== allowedOrigin || !/^application\/json/.test(request.headers['content-type'] || '')) {
          response.writeHead(403).end();
          return;
        }
        try {
          let body = '';
          for await (const chunk of request) {
            body += chunk;
            if (body.length > 1024) {
              response.writeHead(413).end();
              return;
            }
          }
          const { theme } = JSON.parse(body);
          if (!Object.hasOwn(themes, theme)) {
            response.writeHead(400).end();
            return;
          }
          const file = new URL('./site.config.js', import.meta.url);
          const source = await readFile(file, 'utf8');
          const pattern = /^(\s*theme:\s*)['"][a-z]+['"](,?\s*)$/m;
          if (!pattern.test(source)) throw new Error('Не найдена настройка theme');
          await writeFile(file, source.replace(pattern, `$1'${theme}'$2`), 'utf8');
          response.writeHead(200, { 'Content-Type': 'application/json' }).end('{"saved":true}');
        } catch {
          response.writeHead(500).end();
        }
      });
    },
    transformIndexHtml(html) {
      const title = `${site.companyName} — Обмен криптовалют по всему миру`;
      const description = `${site.companyName} — сервис обмена криптовалют. Обмен USDT, BTC, ETH и других цифровых активов. Информация об услугах и условиях обмена.`;
      const tags = [
        { tag: 'meta', attrs: { name: 'description', content: description } },
        { tag: 'meta', attrs: { name: 'author', content: site.companyName } },
        { tag: 'meta', attrs: { name: 'theme-color', content: `hsl(${themes[site.theme].hue}, 60%, 5%)` } },
        { tag: 'meta', attrs: { property: 'og:title', content: title } },
        { tag: 'meta', attrs: { property: 'og:description', content: description } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: site.companyName } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary' } },
        { tag: 'meta', attrs: { name: 'twitter:title', content: title } },
        { tag: 'meta', attrs: { name: 'twitter:description', content: description } },
      ];
      const id = site.googleTagManagerId.trim();
      if (id && !/^GTM-[A-Z0-9]+$/.test(id)) throw new Error('Проверьте googleTagManagerId в site.config.js');
      if (id) {
        tags.push({
          tag: 'script',
          injectTo: 'head',
          children: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`,
        }, {
          tag: 'noscript',
          injectTo: 'body-prepend',
          children: `<iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
        });
      }
      return { html: html.replace('<title>Обмен криптовалют</title>', `<title>${escapeHtml(title)}</title>`), tags };
    },
  }],
});
