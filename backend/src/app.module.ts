import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TestController } from './test.controller';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { RidesModule } from './rides/rides.module';
import { PeerModule } from './peer/peer.module';
import { MatchesModule } from './matches/matches.module';
import { MessagesModule } from './messages/messages.module';
import { PaymentsModule } from './payments/payments.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RideRequestsModule } from './ride-requests/ride-requests.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Tâches planifiées (génération des trajets récurrents)
    ScheduleModule.forRoot(),

    // Base de données MongoDB
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/collaborative-commuting',
    ),

    // Modules fonctionnels
    UsersModule,
    AuthModule,
    RidesModule,
    PeerModule,
    MatchesModule,
    MessagesModule,
    PaymentsModule,
    ReportsModule,
    NotificationsModule,
    RideRequestsModule,
  ],
  controllers: [AppController, TestController],
  providers: [AppService],
})
export class AppModule {}
