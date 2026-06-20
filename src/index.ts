import express, { Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Config
dotenv.config();
import { connectDB } from './config/db';
import { isStripeConfigured } from './config/stripe';
import { isImageKitConfigured, imagekit } from './config/imagekit';

// Middlewares
import { errorHandler } from './middleware/errorMiddleware';
import { apiLimiter } from './middleware/rateLimiter';

// Routes
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import productRoutes from './routes/productRoutes';
import categoryRoutes from './routes/categoryRoutes';
import orderRoutes from './routes/orderRoutes';
import reviewRoutes from './routes/reviewRoutes';
import adminRoutes from './routes/adminRoutes';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable 'trust proxy' (required for rate limiting behind reverse proxies like Render)
app.set('trust proxy', 1);

// Connect to Database
connectDB();

// Middlewares
app.use(helmet());
app.use(morgan('dev'));

// CORS configuration (crucial for cookie-based authentication)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  })
);

app.use(cookieParser());

// Custom JSON body parser middleware to bypass Stripe Webhook
app.use((req: Request, res: Response, next) => {
  if (req.originalUrl === '/api/orders/webhook') {
    next();
  } else {
    express.json()(req, res, next);
  }
});

app.use(express.urlencoded({ extended: true }));

// Apply rate limiter to all api routes except webhook
app.use('/api', (req: Request, res: Response, next) => {
  if (req.originalUrl === '/api/orders/webhook') {
    return next();
  }
  apiLimiter(req, res, next);
});

// Diagnostics & Health Check
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development',
    stripeConfigured: isStripeConfigured,
    imageKitConfigured: isImageKitConfigured,
  });
});

// ImageKit authentication endpoint for client-side uploads
app.get('/api/imagekit/auth', (req: Request, res: Response) => {
  if (isImageKitConfigured && imagekit) {
    const authParams = imagekit.getAuthenticationParameters();
    res.json(authParams);
  } else {
    // Development Mock mode: generate mock parameters
    const mockToken = `mock_ik_tok_${Math.random().toString(36).substring(2, 15)}`;
    const mockExpire = Math.floor(Date.now() / 1000) + 1800; // 30 minutes expiration
    res.json({
      token: mockToken,
      signature: `mock_signature_${crypto.randomUUID()}`,
      expire: mockExpire,
      mockMode: true,
    });
  }
});

// ImageKit server-side upload endpoint
// Body: { file: base64String, fileName: string, folder?: string }
app.post('/api/imagekit/upload', async (req: Request, res: Response) => {
  try {
    const { file, fileName, folder = '/products' } = req.body;

    if (!file || !fileName) {
      res.status(400).json({ message: 'file and fileName are required' });
      return;
    }

    if (isImageKitConfigured && imagekit) {
      const uploadResponse = await imagekit.upload({
        file,
        fileName,
        folder,
        useUniqueFileName: true,
      });

      res.status(200).json({
        success: true,
        url: uploadResponse.url,
        fileId: uploadResponse.fileId,
        name: uploadResponse.name,
        thumbnailUrl: uploadResponse.thumbnailUrl,
      });
    } else {
      // Mock mode fallback
      const mockUrl = `https://ik.imagekit.io/mock/products/${Date.now()}_${fileName}`;
      console.log(`[Mock ImageKit] Would upload "${fileName}" -> ${mockUrl}`);
      res.status(200).json({
        success: true,
        url: mockUrl,
        fileId: `mock_${Date.now()}`,
        name: fileName,
        thumbnailUrl: mockUrl,
        mockMode: true,
      });
    }
  } catch (error: any) {
    console.error('ImageKit upload error:', error);
    res.status(500).json({ message: error.message || 'Image upload failed' });
  }
});


// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);

// Global Error Handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
