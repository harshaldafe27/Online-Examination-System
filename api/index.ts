import express from 'express';
import { apiRouter } from '../server/api.ts';

const app = express();

app.use(express.json());

// Handle both /api prefix and direct paths under serverless rewrites
app.use('/api', apiRouter);
app.use(apiRouter);

export default app;
