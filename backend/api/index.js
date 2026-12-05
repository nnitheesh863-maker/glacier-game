import { createApp } from '../src/app.js';

/**
 * Vercel Serverless Function entry point.
 * Note: On Vercel, API requests run in stateless serverless invocations, while
 * static frontend assets are served directly via vercel.json routing.
 */
const app = createApp({ serveStatic: false });

export default app;
