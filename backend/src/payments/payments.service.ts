import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: InstanceType<typeof Stripe> | null = null;

  constructor(@InjectModel('Booking') private readonly bookingModel: Model<any>) {
    const key = process.env.STRIPE_SECRET_KEY || '';
    if (!key) {
      // Stripe not configured in this environment - continue without payments
      // to allow the app to run for development or test environments.
      return;
    }

    this.stripe = new Stripe(key, {
      apiVersion: '2026-04-22.dahlia',
    });
  }

  async createCheckoutSession(bookingId: string, frontendUrl: string) {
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

    if (!this.stripe) throw new BadRequestException('Stripe non configuré');

    const session = await this.stripe.checkout.sessions.create({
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

  async createPaymentIntent(bookingId: string) {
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

    if (!this.stripe) throw new BadRequestException('Stripe non configuré');

    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: 'eur',
      metadata: { bookingId: bookingId.toString() },
      automatic_payment_methods: { enabled: true },
    });

    await this.bookingModel.findByIdAndUpdate(bookingId, {
      stripeSessionId: intent.id,
    });

    return {
      clientSecret: intent.client_secret,
      amount: totalAmount,
    };
  }

  async handleWebhook(payload: Buffer, signature: string) {
    let event: ReturnType<InstanceType<typeof Stripe>['webhooks']['constructEvent']>;

    if (!this.stripe) throw new BadRequestException('Stripe non configuré');

    try {
      event = this.stripe.webhooks.constructEvent(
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

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as any;
      const bookingId = intent.metadata?.bookingId;
      if (bookingId) {
        await this.bookingModel.findByIdAndUpdate(bookingId, {
          paymentStatus: 'paid',
          status: 'confirmed',
        });
      }
    }

    if (event.type === 'payment_intent.payment_failed') {
      const intent = event.data.object as any;
      const bookingId = intent.metadata?.bookingId;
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
