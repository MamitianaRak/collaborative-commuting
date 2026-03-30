import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Collaborative Commuting API - Backend NestJS';
  }
}
