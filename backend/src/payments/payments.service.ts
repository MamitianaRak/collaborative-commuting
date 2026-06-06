import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: InstanceType<typeof Stripe> | null;

  constructor(
    @InjectModel('Booking') private readonly bookingModel: Model<any>,
  ) {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    this.stripe = stripeKey
      ? new Stripe(stripeKey, {
          apiVersion: '2026-05-27.dahlia',
        })
      : null;
  }

  private getStripe(): InstanceType<typeof Stripe> {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured');
    }
    return this.stripe;
  }

  async createCheckoutSession(bookingId: string, frontendUrl: string) {
    const stripe = this.getStripe();
    const booking = await this.bookingModel
      .findById(bookingId)
      .populate('ride')
      .populate('user')
      .exec();

    if (!booking) throw new NotFoundException('Réservation introuvable');
    if (booking.paymentStatus === 'paid') {
      throw new BadRequestException('Cette réservation est déjà payée');
    }

    const ride = booking.ride as any;
    const totalAmount = ride.price * booking.seats;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `Trajet ${ride.departure} → ${ride.destination}`,
              description: `${booking.seats} place(s) · ${new Date(ride.date).toLocaleDateString('fr-FR')}`,
            },
            unit_amount: Math.round(totalAmount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: { bookingId: bookingId.toString() },
      success_url: `${frontendUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/payment/cancel?bookingId=${bookingId}`,
    });

    await this.bookingModel.findByIdAndUpdate(bookingId, {
      stripeSessionId: session.id,
    });

    return { url: session.url, sessionId: session.id };
  }

  async handleWebhook(payload: Buffer, signature: string) {
    const stripe = this.getStripe();
    let event: ReturnType<InstanceType<typeof Stripe>['webhooks']['constructEvent']>;

    try {
      event = stripe.webhooks.constructEvent(
        payload,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || '',
      );
    } catch {
      throw new BadRequestException('Signature webhook invalide');
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      const bookingId = session.metadata?.bookingId;
      if (bookingId) {
        await this.bookingModel.findByIdAndUpdate(bookingId, {
          paymentStatus: 'paid',
          status: 'confirmed',
        });
      }
    }

    if (event.type === 'checkout.session.expired') {
      const session = event.data.object as any;
      const bookingId = session.metadata?.bookingId;
      if (bookingId) {
        await this.bookingModel.findByIdAndUpdate(bookingId, {
          paymentStatus: 'failed',
        });
      }
    }

    return { received: true };
  }

  async getPaymentStatus(bookingId: string) {
    const booking = await this.bookingModel
      .findById(bookingId)
      .select('paymentStatus stripeSessionId status')
      .exec();

    if (!booking) throw new NotFoundException('Réservation introuvable');
    return {
      paymentStatus: booking.paymentStatus,
      status: booking.status,
      stripeSessionId: booking.stripeSessionId,
    };
  }
}
