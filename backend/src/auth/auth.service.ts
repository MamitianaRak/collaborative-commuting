import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel('User') private userModel: Model<any>,
    private jwtService: JwtService,
  ) {}

  private generateAccessToken(user: any): string {
    const payload = { sub: user._id, email: user.email };
    return this.jwtService.sign(payload, { expiresIn: '15m' });
  }

  private generateRefreshToken(): string {
    return crypto.randomBytes(64).toString('hex');
  }

  private async saveRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const hashedToken = await bcrypt.hash(refreshToken, 10);
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: hashedToken });
  }

  private sanitizeUser(user: any) {
    return {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      bio: user.bio,
      photo: user.photo,
      isDriver: user.isDriver || false,
      rating: user.rating || 0,
      ratingCount: user.ratingCount || 0,
      createdAt: user.createdAt,
    };
  }

  async register(registerDto: RegisterDto) {
    const { email, password, firstName, lastName, phone, isDriver } = registerDto;

    const existingUser = await this.userModel.findOne({ email });
    if (existingUser) {
      this.logger.warn(`Inscription échouée: email déjà utilisé (${email})`);
      throw new ConflictException('Un utilisateur avec cet email existe déjà');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.userModel.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      phone,
      isDriver,
    });

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user._id, refreshToken);

    this.logger.log(`Utilisateur créé: ${user._id} (${email})`);

    return {
      message: 'Utilisateur créé avec succès',
      token: accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.userModel.findOne({ email });
    if (!user) {
      this.logger.warn(`Connexion échouée: email inconnu (${email})`);
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      this.logger.warn(`Connexion échouée: mot de passe invalide (${email})`);
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user._id, refreshToken);

    this.logger.log(`Connexion réussie: ${user._id} (${email})`);

    return {
      token: accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(refreshToken: string) {
    const users = await this.userModel.find({ refreshToken: { $ne: null } });

    for (const user of users) {
      const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
      if (isValid) {
        const newAccessToken = this.generateAccessToken(user);
        const newRefreshToken = this.generateRefreshToken();
        await this.saveRefreshToken(user._id, newRefreshToken);

        this.logger.log(`Token rafraîchi: ${user._id}`);

        return {
          token: newAccessToken,
          refreshToken: newRefreshToken,
        };
      }
    }

    this.logger.warn('Refresh token invalide');
    throw new UnauthorizedException('Refresh token invalide');
  }

  async logout(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: null });
    this.logger.log(`Déconnexion: ${userId}`);
    return { message: 'Déconnexion réussie' };
  }

  async forgotPassword(email: string) {
    const user = await this.userModel.findOne({ email });

    // Toujours retourner le même message pour ne pas révéler si l'email existe
    if (!user) {
      this.logger.warn(`Reset password: email inconnu (${email})`);
      return { message: 'Si cet email existe, un lien de réinitialisation a été envoyé' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = await bcrypt.hash(resetToken, 10);

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 heure
    await user.save();

    this.logger.log(`Token de reset généré pour: ${user._id}`);

    // TODO: Envoyer l'email avec le token
    // Pour le TPI, on retourne le token dans la réponse
    return {
      message: 'Si cet email existe, un lien de réinitialisation a été envoyé',
      // En production, ne JAMAIS retourner le token ici — l'envoyer par email
      resetToken,
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const users = await this.userModel.find({
      resetPasswordToken: { $ne: null },
      resetPasswordExpires: { $gt: new Date() },
    });

    for (const user of users) {
      const isValid = await bcrypt.compare(token, user.resetPasswordToken);
      if (isValid) {
        user.password = await bcrypt.hash(newPassword, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        user.refreshToken = null; // Invalider les sessions existantes
        await user.save();

        this.logger.log(`Mot de passe réinitialisé: ${user._id}`);

        return { message: 'Mot de passe réinitialisé avec succès' };
      }
    }

    this.logger.warn('Reset password: token invalide ou expiré');
    throw new BadRequestException('Token invalide ou expiré');
  }

  async getMe(user: any) {
    return this.sanitizeUser(user);
  }
}
