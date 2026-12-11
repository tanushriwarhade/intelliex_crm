import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import authRoutes from './routes/auth.routes';
import dashboardRoutes from './routes/dashboard.routes';
import customersRoutes from './routes/customers.routes';
import productsRoutes from './routes/products.routes';
import inventoryRoutes from './routes/inventory.routes';
import metalRatesRoutes from './routes/metal-rates.routes';
import salesRoutes from './routes/sales.routes';
import purchasesRoutes from './routes/purchases.routes';
import suppliersRoutes from './routes/suppliers.routes';
import repairsRoutes from './routes/repairs.routes';
import customOrdersRoutes from './routes/custom-orders.routes';
import accountingRoutes from './routes/accounting.routes';
import employeesRoutes from './routes/employees.routes';
import loyaltyRoutes from './routes/loyalty.routes';
import tasksRoutes from './routes/tasks.routes';
import notificationsRoutes from './routes/notifications.routes';
import reportsRoutes from './routes/reports.routes';
import whatsappRoutes from './routes/whatsapp.routes';
import branchesRoutes from './routes/branches.routes';
import settingsRoutes from './routes/settings.routes';
import usersRoutes from './routes/users.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Swagger Specification
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'IntellieX Jewellery CRM & ERP SaaS API',
      version: '1.0.0',
      description: 'Production-ready REST API for Indian Jewellery Stores, Multi-Branch Showrooms, Wholesalers, and Manufacturers.',
      contact: {
        name: 'IntellieX Softwares',
        url: 'https://www.intelliexsoftware.com/',
      },
    },
    servers: [
      {
        url: `http://localhost:${PORT}/api/v1`,
        description: 'Local Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Root & Chrome DevTools well-known probe
app.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'ONLINE',
    service: 'IntellieX Jewellery CRM API',
    docs: '/api-docs',
    health: '/health',
  });
});

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req: Request, res: Response) => {
  res.json({});
});

// Health Check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ONLINE',
    service: 'IntellieX Jewellery CRM API',
    company: 'IntellieX Softwares',
    timestamp: new Date().toISOString(),
  });
});

// Mount API v1 Routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/customers', customersRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/metal-rates', metalRatesRoutes);
app.use('/api/v1/sales', salesRoutes);
app.use('/api/v1/purchases', purchasesRoutes);
app.use('/api/v1/suppliers', suppliersRoutes);
app.use('/api/v1/repairs', repairsRoutes);
app.use('/api/v1/custom-orders', customOrdersRoutes);
app.use('/api/v1/accounting', accountingRoutes);
app.use('/api/v1/employees', employeesRoutes);
app.use('/api/v1/loyalty', loyaltyRoutes);
app.use('/api/v1/tasks', tasksRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/whatsapp', whatsappRoutes);
app.use('/api/v1/branches', branchesRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/users', usersRoutes);

// 404 Handler (avoids Express default-src 'none' finalhandler response)
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled API Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  INTELLIEX JEWELLERY CRM API SERVER STARTED`);
    console.log(`  Port: http://localhost:${PORT}`);
    console.log(`  Swagger Docs: http://localhost:${PORT}/api-docs`);
    console.log(`  Health Check: http://localhost:${PORT}/health`);
    console.log(`====================================================`);
  });
}

export default app;
