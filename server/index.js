import 'dotenv/config';
import app from './app.js';
import connectDatabase from './config/db.js';
import logger from './config/logger.js';

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  const mongoose = await connectDatabase();

  const server = app.listen(port, () => {
    logger.info({ event: 'server_listening', port });
  });

  const shutdown = async (signal) => {
    logger.info({ event: 'server_shutdown', signal });
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error) => {
  logger.error({
    event: 'server_start_failed',
    errorName: typeof error.name === 'string' ? error.name.slice(0, 80) : 'Error',
  });
  process.exit(1);
});
