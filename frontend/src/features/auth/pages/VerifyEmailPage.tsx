import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, Button } from "../../../shared/components";
import { authService } from "../services/auth.service";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const hasVerified = useRef(false);

  useEffect(() => {
    if (hasVerified.current) return;
    hasVerified.current = true;

    const verifyEmail = async () => {
      const token = searchParams.get("token");

      if (!token) {
        setStatus("error");
        setMessage("Token de vérification manquant");
        return;
      }

      try {
        const response = await authService.verifyEmail(token);
        setStatus("success");
        setMessage(response.message);
        setTimeout(() => navigate("/dashboard"), 3000);
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error ? error.message : "Erreur lors de la vérification"
        );
      }
    };

    verifyEmail();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <div className="text-center p-8">
          {status === "loading" && (
            <>
              <h2 className="text-2xl font-bold mb-4">Vérification de votre email...</h2>
              <p className="text-gray-600">Veuillez patienter...</p>
            </>
          )}

          {status === "success" && (
            <>
              <h2 className="text-2xl font-bold text-green-600 mb-4">✅ Email vérifié!</h2>
              <p className="text-gray-700 mb-2">{message}</p>
              <p className="text-sm text-gray-500">
                Redirection au dashboard dans 3 secondes...
              </p>
            </>
          )}

          {status === "error" && (
            <>
              <h2 className="text-2xl font-bold text-red-600 mb-4">❌ Erreur de vérification</h2>
              <p className="text-gray-700 mb-6">{message}</p>
              <Button onClick={() => navigate("/login")} className="w-full">
                Retour à la connexion
              </Button>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
