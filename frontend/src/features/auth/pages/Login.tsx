import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../context/AuthContext";
import { ControlledInput, Button, Card } from "../../../shared/components";
import {
  loginSchema,
  type LoginCredentials,
} from "../zod-schemas/auth.schemas";
import type { AxiosError } from "axios";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginCredentials) => {
    setServerError("");
    try {
      await login(data);
      navigate("/");
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>;
      setServerError(
        axiosError.response?.data?.message || "Erreur de connexion",
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-theme(spacing.16))] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Connexion</h2>
          <p className="text-gray-600 mt-2">
            Connectez-vous à votre compte CovoitHub
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} data-testid="login-form">
            {serverError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {serverError}
              </div>
            )}

            <ControlledInput
              control={control}
              name="email"
              label="Email"
              type="email"
              placeholder="votre@email.com"
              data-testid="login-email-input"
              required
            />

            <ControlledInput
              control={control}
              name="password"
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              data-testid="login-password-input"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              data-testid="login-submit-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Connexion..." : "Se connecter"}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Link
              to="/forgot-password"
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <div className="mt-4 text-center">
            <p className="text-gray-600">
              Pas encore de compte ?{" "}
              <Link
                to="/register"
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                S&apos;inscrire
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;
