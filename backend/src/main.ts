import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ExpressPeerServer } from 'peer';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Récupérer les variables d'environnement
  const port = configService.get<number>('PORT', 5000);
  const host = configService.get<string>('HOST', '0.0.0.0');
  const corsOrigin = configService.get<string>('CORS_ORIGIN', '*');
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const peerPath = configService.get<string>('PEER_PATH', '/peer');

  // Configuration CORS
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  // Validation globale
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuration du préfixe API avec exclusions
  app.setGlobalPrefix('api', {
    exclude: ['test-peer', 'debug-peer', 'health'],
  });

  // Initialiser le serveur HTTP
  await app.listen(port, host);

  // Configurer PeerJS après le démarrage du serveur
  const server = app.getHttpServer();
  const peerServer = ExpressPeerServer(server, {
    path: '/',
    allow_discovery: true,
  });

  // Événements PeerJS
  peerServer.on('connection', (client) => {
    logger.log(`Client PeerJS connecté: ${client.getId()}`);
  });

  peerServer.on('disconnect', (client) => {
    logger.log(`Client PeerJS déconnecté: ${client.getId()}`);
  });

  // Monter PeerJS sur le path configuré
  app.use(peerPath, peerServer);

  logger.log(`Serveur démarré sur le port ${port} [${nodeEnv}]`);
  logger.log(`API: http://localhost:${port}/api`);
  logger.log(`PeerJS: http://localhost:${port}${peerPath}`);
}

bootstrap();
