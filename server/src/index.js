import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';

const bootstrapServer = async () => {
  try {
    await connectDatabase();
    app.listen(env.port, () => {
      console.log(`[Server] EduExam Pro API đang lắng nghe tại http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('[Fatal] Không thể khởi động máy chủ:', error);
    process.exit(1);
  }
};

bootstrapServer();
