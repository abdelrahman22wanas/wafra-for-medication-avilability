import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// The .env file lives at the repo root (see .env.example). Load it before anything reads process.env.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const { NestFactory } = await import('@nestjs/core');
const { DocumentBuilder, SwaggerModule } = await import('@nestjs/swagger');
const { default: cookieParser } = await import('cookie-parser');
const { AppModule } = await import('./app.module.js');
const { config } = await import('./common/config.js');

const app = await NestFactory.create(AppModule);
app.setGlobalPrefix('api');
app.use(cookieParser());
app.enableCors({ origin: config.webOrigin, credentials: true });

const docs = new DocumentBuilder()
  .setTitle('Wafra API')
  .setDescription('Medicine availability platform for El Alamein. Sign in sets an httpOnly cookie.')
  .setVersion('0.1')
  .addCookieAuth('wafra_session')
  .build();
SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, docs));

// Not awaited: Vercel opens the port only after this file has finished loading.
void app.listen(process.env.PORT ?? 4000);
