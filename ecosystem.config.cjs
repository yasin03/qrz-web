// pm2 ile yayın: `pm2 start ecosystem.config.cjs` (build sonrası .next/standalone dizininde,
// .next/static ve public kopyalanmış olarak). server.js, Next'in build'de ürettiği dosyadır;
// elle yazılmış özel sunucu kullanılmaz (output: "standalone" ile uyumsuz).
module.exports = {
  apps: [
    {
      name: "qrz-web",
      script: "server.js",
      env: {
        NODE_ENV: "production",
        PORT: 3002,
        // Yalnızca IIS erişir; dışarıya açılmaz
        HOSTNAME: "127.0.0.1",
        // ARR'nin boşta bağlantı süresinden uzun olmalı (yoksa ara ara 502)
        KEEP_ALIVE_TIMEOUT: 65000,
      },
    },
  ],
};
