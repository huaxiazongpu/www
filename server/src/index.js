import app from './app.js';
import { connectDB } from './db/connect.js';
import { config } from './config/index.js';
import { ensureDemoHall } from './utils/ensureDemoHall.js';

await connectDB();
await ensureDemoHall();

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
