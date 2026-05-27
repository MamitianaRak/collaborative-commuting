import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle, Loader } from "lucide-react";

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader size={40} className="animate-spin text-primary-600" />
        <p className="text-gray-600">Confirmation du paiement...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4">
      <div className="bg-green-50 rounded-full p-6">
        <CheckCircle size={64} className="text-green-500" />
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Paiement confirmé !</h1>
        <p className="text-gray-600">Votre réservation est maintenant payée et confirmée.</p>
      </div>
      <Link to="/dashboard" className="btn-primary">
        Voir mes réservations
      </Link>
    </div>
  );
};

export default PaymentSuccess;
