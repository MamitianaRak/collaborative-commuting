import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Req,
  Headers,
  UseGuards,
  RawBodyRequest,
} from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout-session')
  createCheckoutSession(
    @Body('bookingId') bookingId: string,
    @Req() req: Request,
  ) {
    const frontendUrl =
      process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
    return this.paymentsService.createCheckoutSession(bookingId, frontendUrl);
  }

  @UseGuards(JwtAuthGuard)
  @Post('payment-intent')
  createPaymentIntent(@Body('bookingId') bookingId: string) {
    return this.paymentsService.createPaymentIntent(bookingId);
  }

  @Post('webhook')
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.paymentsService.handleWebhook(req.rawBody, signature);
  }

  @UseGuards(JwtAuthGuard)
  @Get('status/:bookingId')
  getPaymentStatus(@Param('bookingId') bookingId: string) {
    return this.paymentsService.getPaymentStatus(bookingId);
  }
}
