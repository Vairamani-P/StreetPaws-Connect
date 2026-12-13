import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import apiRoutes from './routes/index.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import notFoundMiddleware from './middleware/notFoundMiddleware.js';
import requireCsrf from './middleware/csrfMiddleware.js';
import securityMiddleware from './middleware/securityMiddleware.js';
import requestLogger from './middleware/requestLogger.js';
import { apiRateLimit } from './middleware/rateLimit.js';
import { createCorsOptions } from './config/cors.js';

const app = express();

app.disable('x-powered-by');
app.use(securityMiddleware());
app.use(cors(createCorsOptions()));
app.use(requestLogger);
app.use(apiRateLimit);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(requireCsrf);

app.use('/api', apiRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
