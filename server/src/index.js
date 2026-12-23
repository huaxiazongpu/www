import app from './app.js';
import { connectDB } from './db/connect.js';
import { config } from './config/index.js';
import { ensureDemoHall } from './utils/ensureDemoHall.js';
import { ensurePersonNames } from './utils/ensurePersonNames.js';
import { ensureGenealogySurnames } from './utils/ensureGenealogySurnames.js';

await connectDB();
await ensureDemoHall();
await ensureGenealogySurnames();
await ensurePersonNames();

const server = app.listen(config.port, () => {
  console.log(`[server] 华夏总谱 API 已启动: http://localhost:${config.port}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(async () => {
      await import('mongoose').then((m) => m.default.disconnect());
      process.exit(0);
    });
  });
}
