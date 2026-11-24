import express from 'express';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { api } from './routes';
import { openapi } from './swagger';
import { errorHandler, notFoundHandler } from './middleware';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.use('/swagger', swaggerUi.serve, swaggerUi.setup(openapi as any));
  app.use('/api', api);
  app.use('/api', notFoundHandler);

  // Telas HTML/CSS/JS puro
  app.use(express.static(path.resolve(__dirname, '../public')));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
