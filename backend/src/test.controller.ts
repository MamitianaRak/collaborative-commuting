import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import * as path from 'path';

@Controller()
export class TestController {
  @Get('test-peer')
  getTestPeer(@Res() res: Response) {
    res.sendFile(path.join(__dirname, '..', 'test-peer.html'));
  }

  @Get('debug-peer')
  getDebugPeer(@Res() res: Response) {
    res.sendFile(path.join(__dirname, '..', 'debug-peer.html'));
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'collaborative-commuting-backend',
    };
  }
}
