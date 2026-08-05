import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { loadOpenApiSpec } from './loadOpenApi.js';

export function createApp() {
  const app = express();
  const openApiSpec = loadOpenApiSpec();

  app.use(cors());
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'Palu API',
    })
  );

  app.use(helmet());
  app.use(express.json());

  app.use('/api/v1', apiRouter);

  app.use(errorHandler);
  return app;
}
