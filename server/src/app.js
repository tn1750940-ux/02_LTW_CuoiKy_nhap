import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import apiRouter from './routes/index.js';
import { notFoundMiddleware, errorMiddleware } from './middlewares/errorMiddleware.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

// Gắn toàn bộ REST API dưới tiền tố /api
app.use('/api', apiRouter);

// Bắt lỗi đường dẫn 404 và xử lý lỗi tập trung
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
