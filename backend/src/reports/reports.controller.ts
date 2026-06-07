import { Controller, Post, Delete, Get, Body, Param, Logger } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { Auth, CurrentUser } from '../auth/decorators';

@Controller('users')
export class ReportsController {
  private readonly logger = new Logger(ReportsController.name);

  constructor(private readonly reportsService: ReportsService) {}

  @Auth()
  @Post(':id/report')
  async reportUser(
    @Param('id') reportedId: string,
    @Body() dto: CreateReportDto,
    @CurrentUser('_id') reporterId: string,
  ) {
    this.logger.log(`POST /users/${reportedId}/report by ${reporterId}`);
    return this.reportsService.reportUser(reporterId, reportedId, dto);
  }

  @Auth()
  @Post(':id/block')
  async blockUser(
    @Param('id') blockedId: string,
    @CurrentUser('_id') blockerId: string,
  ) {
    this.logger.log(`POST /users/${blockedId}/block by ${blockerId}`);
    return this.reportsService.blockUser(blockerId, blockedId);
  }

  @Auth()
  @Delete(':id/block')
  async unblockUser(
    @Param('id') blockedId: string,
    @CurrentUser('_id') blockerId: string,
  ) {
    this.logger.log(`DELETE /users/${blockedId}/block by ${blockerId}`);
    return this.reportsService.unblockUser(blockerId, blockedId);
  }

  @Auth()
  @Get('me/blocked')
  async getBlockedUsers(@CurrentUser('_id') userId: string) {
    this.logger.log(`GET /users/me/blocked by ${userId}`);
    return this.reportsService.getBlockedUsers(userId);
  }
}
