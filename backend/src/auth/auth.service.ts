import { Injectable, UnauthorizedException, ConflictException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import * as bcrypt from "bcryptjs";

@Injectable()
export class AuthService {
  constructor(@InjectModel("User") private userModel: Model<any>) {}

  async register(registerDto: any) {
    const { email, password, name, phone } = registerDto;

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await this.userModel.findOne({ email });
    if (existingUser) {
      throw new ConflictException("Un utilisateur avec cet email existe déjà");
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Créer l'utilisateur
    const user = await this.userModel.create({
      email,
      password: hashedPassword,
      name,
      phone,
    });

    return {
      message: "Utilisateur créé avec succès",
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
      },
    };
  }

  async login(loginDto: any) {
    const { email, password } = loginDto;

    // Trouver l'utilisateur
    const user = await this.userModel.findOne({ email });
    if (!user) {
      throw new UnauthorizedException("Email ou mot de passe incorrect");
    }

    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException("Email ou mot de passe incorrect");
    }

    // Générer un token simple (à améliorer avec JWT plus tard)
    const token = Buffer.from(`${user._id}:${Date.now()}`).toString("base64");

    return {
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        rating: user.rating || 5.0,
      },
    };
  }
}
