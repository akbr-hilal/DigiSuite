import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('DigitaSuiteBootstrap');
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Global API Prefix
  app.setGlobalPrefix('api/v1');

  // Dynamic CORS Configuration (Local, Staging & Production)
  const defaultOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
  ];

  const envOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : [];

  const allowedOrigins = [...defaultOrigins, ...envOrigins];

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        const isAllowed = allowedOrigins.some(
          (allowed) => origin === allowed || origin.endsWith(allowed.replace('https://', '.'))
        );
        if (isAllowed) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Tenant-ID'],
  });

  // Global Pipe Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.PORT || 5000;

  // OpenAPI Swagger Setup (Hanya aktif jika ENABLE_SWAGGER='true' secara eksplisit di .env lokal)
  const isSwaggerEnabled = process.env.ENABLE_SWAGGER === 'true';

  if (isSwaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('DigitaSuite Enterprise API Documentation')
      .setDescription(
        'Dokumentasi OpenAPI Swagger resmi untuk Platform Single-Entry DigitaSuite PT DigitaLink Global Integration Innovation (DigitaPoS, DigitaStock, DigitaCash & Dynamic Modules).'
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          description: 'Masukkan JWT Token untuk otentikasi API',
          in: 'header',
        },
        'JWT-auth'
      )
      .addTag('Subscriptions', 'Manajemen Subskripsi Modul Tenant (Owner & Admin Only)')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        filter: true,
        showRequestDuration: true,
      },
      customSiteTitle: 'DigitaSuite API Docs - Swagger',
    });

    logger.log(`📚 Swagger API Documentation available on: http://localhost:${port}/docs`);
  } else {
    logger.log(`🔒 Swagger API Documentation dinonaktifkan demi keamanan (/docs mengembalikan 404).`);
  }

  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 DigitaSuite Core Backend Engine running on: http://localhost:${port}/api/v1`);
}
bootstrap();
