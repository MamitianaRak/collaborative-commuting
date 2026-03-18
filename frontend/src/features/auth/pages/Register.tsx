import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { useAuth } from "../context/AuthContext";
import { ControlledInput, Button, Card } from "../../../shared/components";
import {
  registerSchema,
  type RegisterFormData,
} from "../zod-schemas/auth.schemas";
import type { AxiosError } from "axios";

const Register = () => {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setServerError("");
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        phone: data.phone,
      });
      navigate("/login");
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>;
      setServerError(
        axiosError.response?.data?.message || "Erreur lors de l'inscription",
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-theme(spacing.16))] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Inscription</h2>
          <p className="text-gray-600 mt-2">
            Créez votre compte CovoitHub gratuitement
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)}>
            {serverError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {serverError}
              </div>
            )}

            <ControlledInput
              control={control}
              name="firstName"
              label="Prénom"
              placeholder="Jean"
              required
            />

            <ControlledInput
              control={control}
              name="lastName"
              label="Nom"
              placeholder="Dupont"
              required
            />

            <ControlledInput
              control={control}
              name="email"
              label="Email"
              type="email"
              placeholder="votre@email.com"
              required
            />

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Téléphone <span className="text-red-500 ml-1">*</span>
              </label>
              <Controller
                name="phone"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <PhoneInput
                    international
                    defaultCountry="FR"
                    value={value}
                    onChange={(val) => onChange(val || "")}
                  />
                )}
              />
              {errors.phone && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <ControlledInput
              control={control}
              name="password"
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              required
            />

            <ControlledInput
              control={control}
              name="confirmPassword"
              label="Confirmer le mot de passe"
              type="password"
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Inscription..." : "S'inscrire"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Déjà un compte ?{" "}
              <Link
                to="/login"
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                Se connecter
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Register;
