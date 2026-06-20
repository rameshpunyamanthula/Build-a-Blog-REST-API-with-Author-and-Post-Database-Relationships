import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authorRouter from './routes/author.routes';
import postRouter from './routes/post.routes';
import { errorHandler } from './middlewares/error.middleware';
import { prisma } from './utils/db';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON body parser
app.use(cors());
app.use(express.json());

// Request logging middleware (optional, but helpful for debugging/eval)
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Mount Routes
app.use('/authors', authorRouter);
app.use('/posts', postRouter);

// Root path documentation / welcome
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to the RESTful Blog API',
    endpoints: {
      authors: '/authors',
      posts: '/posts',
    },
  });
});

// Centralized Error Handling Middleware (must be registered last)
app.use(errorHandler);

// Database connection startup health-check and server startup
async function startServer() {
  try {
    console.log('Connecting to database...');
    // Attempt database connection
    await prisma.$connect();
    console.log('Successfully connected to the database.');

    const server = app.listen(PORT, () => {
      console.log(`Server is running and listening on port ${PORT}`);
    });

    return server;
  } catch (error) {
    console.error('CRITICAL ERROR: Failed to connect to the database upon startup.');
    console.error(error);
    process.exit(1);
  }
}

// Export app and server start promise for testing
export { app, startServer };

// Start the server if this file is run directly
if (require.main === module) {
  startServer();
}
