import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const webUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/verify-email?token=${token}`;
    const mobileUrl = `covoithub://verify-email?token=${token}`;

    await this.transporter.sendMail({
      from: `"CovoitHub" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'Vérifiez votre email - CovoitHub',
      html: `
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
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/reset-password?token=${token}`;

    await this.transporter.sendMail({
      from: `"CovoitHub" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'Réinitialiser votre mot de passe - CovoitHub',
      html: `
        <h2>Réinitialisation du mot de passe</h2>
        <p>Cliquez sur le lien ci-dessous pour réinitialiser votre mot de passe:</p>
        <a href="${resetUrl}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">
          Réinitialiser mon mot de passe
        </a>
        <p>Ce lien expire dans 1 heure.</p>
      `,
    });
  }
}
