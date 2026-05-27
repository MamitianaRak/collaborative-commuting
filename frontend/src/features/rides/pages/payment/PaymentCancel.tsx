import { Link, useSearchParams } from "react-router-dom";
import { XCircle } from "lucide-react";

const PaymentCancel = () => {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("bookingId");

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4">
      <div className="bg-red-50 rounded-full p-6">
        <XCircle size={64} className="text-red-400" />
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Paiement annulé</h1>
        <p className="text-gray-600">Votre réservation est conservée mais n&apos;est pas encore payée.</p>
      </div>
      <div className="flex gap-4">
        {bookingId && (
          <Link to="/dashboard" className="btn-primary">
            Réessayer le paiement
          </Link>
        )}
        <Link to="/dashboard" className="btn-outline">
          Retour au dashboard
        </Link>
      </div>
    </div>
  );
};

export default PaymentCancel;
