export interface SanitizedUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio?: string;
  photo?: string;
  isDriver: boolean;
  rating: number;
  ratingCount: number;
  emailVerified: boolean;
  createdAt: Date;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: SanitizedUser;
  message?: string;
}
