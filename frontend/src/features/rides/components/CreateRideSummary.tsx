interface CreateRideSummaryProps {
  departure: string;
  destination: string;
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  isImmediate: boolean;
  className?: string;
}

const formatDate = (date: string): string => {
  if (!date) {
    return "À renseigner";
  }

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return "À renseigner";
  }

  return parsed.toLocaleDateString("fr-FR");
};

const formatTime = (time: string, isImmediate: boolean): string => {
  if (isImmediate) {
    return "Maintenant";
  }

  return time || "À renseigner";
};

const formatPrice = (price: number): string => {
  if (!price) {
    return "À renseigner";
  }

  return `${price} EUR`;
};

const hasCriticalInfo = ({
  departure,
  destination,
  date,
  time,
  price,
  availableSeats,
  isImmediate,
}: CreateRideSummaryProps): boolean => {
  return (
    Boolean(departure) &&
    Boolean(destination) &&
    Boolean(price) &&
    Boolean(availableSeats) &&
    (isImmediate || (Boolean(date) && Boolean(time)))
  );
};

const CreateRideSummary = ({
  departure,
  destination,
  date,
  time,
  price,
  availableSeats,
  isImmediate,
  className = "",
}: CreateRideSummaryProps) => {
  const isReady = hasCriticalInfo({
    departure,
    destination,
    date,
    time,
    price,
    availableSeats,
    isImmediate,
  });

  return (
    <div
      data-testid="create-ride-summary"
      className={`mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-900">
          Récapitulatif avant publication
        </h3>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            isImmediate
              ? "bg-green-100 text-green-700"
              : "bg-primary-100 text-primary-700"
          }`}
        >
          {isImmediate ? "Mode immédiat" : "Mode planifié"}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Départ</dt>
          <dd className="truncate font-medium text-gray-900">
            {departure || "À renseigner"}
          </dd>
        </div>
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Destination</dt>
          <dd className="truncate font-medium text-gray-900">
            {destination || "À renseigner"}
          </dd>
        </div>
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Date</dt>
          <dd className="font-medium text-gray-900">{formatDate(date)}</dd>
        </div>
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Heure</dt>
          <dd className="font-medium text-gray-900">
            {formatTime(time, isImmediate)}
          </dd>
        </div>
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Prix</dt>
          <dd className="font-medium text-gray-900">{formatPrice(price)}</dd>
        </div>
        <div className="rounded-lg border border-gray-100 bg-white px-3 py-2">
          <dt className="text-gray-500">Places</dt>
          <dd className="font-medium text-gray-900">
            {availableSeats || "À renseigner"}
          </dd>
        </div>
      </dl>

      <p
        className={`mt-3 text-xs font-medium ${
          isReady ? "text-green-700" : "text-amber-700"
        }`}
      >
        {isReady
          ? "Vérification terminée : toutes les informations critiques sont renseignées."
          : "Vérification finale : complétez les informations manquantes avant publication."}
      </p>
    </div>
  );
};

export default CreateRideSummary;
