import { Injectable, Logger } from '@nestjs/common';
import { BrevoClient } from '@getbrevo/brevo';

@Injectable()
export class EmailService {
  private readonly client: BrevoClient;
  private readonly logger = new Logger(EmailService.name);
  private readonly isReal: boolean;
  private readonly fromEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@covoithub.fr';
  private readonly fromName = 'CovoitHub';

  constructor() {
    const apiKey = process.env.BREVO_API_KEY || '';
    const isProd = process.env.NODE_ENV === 'production';
    this.isReal = isProd && !!apiKey;
    this.client = new BrevoClient({ apiKey });
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    if (!this.isReal) {
      this.logger.debug(`[DEV] Verification email for ${email} — token: ${token}`);
      return;
    }
    const webUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/verify-email?token=${token}`;
    const mobileUrl = `covoithub://verify-email?token=${token}`;

    await this.client.transactionalEmails.sendTransacEmail({
      sender: { email: this.fromEmail, name: this.fromName },
      to: [{ email }],
      subject: 'Vérifiez votre email - CovoitHub',
      htmlContent: `
        <h2>Bienvenue sur CovoitHub!</h2>
        <p>Cliquez sur le lien ci-dessous pour vérifier votre email:</p>
        <a href="${webUrl}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">
          Vérifier mon email (Web)
        </a>
        <br/><br/>
        <a href="${mobileUrl}" style="padding: 10px 20px; background: #28a745; color: white; text-decoration: none; border-radius: 5px;">
          Ouvrir dans l'app mobile
        </a>
        <p>Ces liens expirent dans 24 heures.</p>
        <p>Si vous n'avez pas créé de compte, ignorez cet email.</p>
      `,
    });
    this.logger.log(`Verification email sent to: ${email}`);
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    if (!this.isReal) {
      this.logger.debug(`[DEV] Password reset email for ${email} — token: ${token}`);
      return;
    }
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/reset-password?token=${token}`;

    await this.client.transactionalEmails.sendTransacEmail({
      sender: { email: this.fromEmail, name: this.fromName },
      to: [{ email }],
      subject: 'Réinitialiser votre mot de passe - CovoitHub',
      htmlContent: `
        <h2>Réinitialisation du mot de passe</h2>
        <p>Cliquez sur le lien ci-dessous pour réinitialiser votre mot de passe:</p>
        <a href="${resetUrl}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">
          Réinitialiser mon mot de passe
        </a>
        <p>Ce lien expire dans 1 heure.</p>
      `,
    });
    this.logger.log(`Password reset email sent to: ${email}`);
  }
}
