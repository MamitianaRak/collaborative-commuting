import { useMemo, useState } from "react";
import { ArrowRight, MapPin, Sparkles, Star } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Card, Loading, Button } from "../../../shared/components";
import LocationPicker from "../../rides/components/LocationPicker";
import { matchService } from "../services/match.service";
import type { MatchSuggestion } from "../types/match.types";

const clampScore = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const Suggestions = () => {
  const [departureName, setDepartureName] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [departureCoords, setDepartureCoords] = useState<[number, number] | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<[number, number] | null>(null);
  const [proximityThreshold, setProximityThreshold] = useState(20);
  const [maxResults, setMaxResults] = useState(10);
  const [suggestions, setSuggestions] = useState<MatchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const canSearch = useMemo(
    () => Boolean(departureCoords && destinationCoords),
    [departureCoords, destinationCoords],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!departureCoords || !destinationCoords) {
      setError("Please select both departure and destination locations.");
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    const [departureLon, departureLat] = departureCoords;
    const [destinationLon, destinationLat] = destinationCoords;

    try {
      const data = await matchService.getSuggestions({
        departureLatitude: departureLat,
        departureLongitude: departureLon,
        destinationLatitude: destinationLat,
        destinationLongitude: destinationLon,
        proximityThreshold,
        maxResults,
      });
      setSuggestions(data);
    } catch {
      setError("Unable to load suggestions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      <div className="relative overflow-hidden">
        <div className="absolute -top-40 right-10 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute top-32 left-0 h-60 w-60 rounded-full bg-rose-500/10 blur-3xl" />
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm uppercase tracking-[0.2em] text-indigo-100">
              <Sparkles size={16} />
              Smart suggestions
            </div>
            <h1 className="mt-6 text-4xl font-semibold leading-tight md:text-5xl">
              Find rides that match your rhythm
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-indigo-100/80">
              Compare proximity, frequency, and driver rating to get the best rides
              for your routine.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-16">
        <Card className="bg-white/95 text-slate-900 shadow-2xl border border-white/10">
          <form onSubmit={handleSubmit} className="grid gap-6 p-6 md:p-8">
            <div className="grid gap-6 md:grid-cols-2">
              <LocationPicker
                label="Departure"
                value={departureName}
                placeholder="Select departure"
                onInputChange={setDepartureName}
                onLocationChange={(name, coords) => {
                  setDepartureName(name);
                  setDepartureCoords(coords);
                }}
              />
              <LocationPicker
                label="Destination"
                value={destinationName}
                placeholder="Select destination"
                onInputChange={setDestinationName}
                onLocationChange={(name, coords) => {
                  setDestinationName(name);
                  setDestinationCoords(coords);
                }}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Proximity radius (km)
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={proximityThreshold}
                  onChange={(e) => setProximityThreshold(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Max results
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxResults}
                  onChange={(e) => setMaxResults(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </label>
              <div className="flex items-end">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-slate-900 text-white hover:bg-slate-800"
                  disabled={!canSearch || loading}
                >
                  {loading ? "Searching..." : "Get suggestions"}
                </Button>
              </div>
            </div>

            {!canSearch && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                Select both locations to unlock suggestions.
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}
          </form>
        </Card>

        {loading && <Loading />}

        {!loading && hasSearched && suggestions.length === 0 && !error && (
          <div className="mx-auto mt-12 max-w-2xl text-center text-indigo-100">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
              <MapPin size={24} />
            </div>
            <h2 className="text-2xl font-semibold">No suggestions yet</h2>
            <p className="mt-2 text-indigo-200/70">
              Try adjusting the radius or choose nearby cities to get matches.
            </p>
          </div>
        )}

        {!loading && suggestions.length > 0 && (
          <div className="mt-12 grid gap-6">
            {suggestions.map((item) => (
              <SuggestionCard key={item.ride._id} suggestion={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const SuggestionCard = ({ suggestion }: { suggestion: MatchSuggestion }) => {
  const { ride } = suggestion;
  const score = clampScore(suggestion.score);
  const proximityScore = clampScore(suggestion.proximityScore);
  const frequencyScore = clampScore(suggestion.frequencyScore);

  return (
    <Card className="border border-white/10 bg-white/95 text-slate-900 shadow-xl">
      <div className="grid gap-6 p-6 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-indigo-600">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1">
              <Sparkles size={14} /> Score {score}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
              Proximity {proximityScore}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
              Frequency {frequencyScore}
            </span>
          </div>

          <div className="mt-5 grid gap-2 text-lg font-semibold text-slate-900">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-indigo-500" />
              {ride.departure}
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <ArrowRight size={16} />
              {ride.destination}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
            <span>
              {ride.date &&
                format(new Date(ride.date), "dd MMM yyyy", { locale: fr })}
            </span>
            <span>{ride.time}</span>
            <span>{ride.availableSeats} seats</span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl bg-slate-900 px-4 py-3 text-white">
            <div className="text-sm uppercase text-slate-300">Price</div>
            <div className="text-3xl font-semibold">{ride.price}€</div>
          </div>

          <div className="rounded-2xl border border-slate-200 px-4 py-3">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Driver rating</span>
              <span className="flex items-center gap-1 font-semibold text-slate-900">
                <Star size={14} className="text-yellow-500" />
                {suggestion.driverRating || ride.driver?.rating || "-"}
              </span>
            </div>
            <div className="mt-3 text-xs text-slate-500">
              {ride.driver
                ? `${ride.driver.firstName} ${ride.driver.lastName}`
                : "Driver"}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 px-4 py-3">
            <div className="text-xs font-semibold text-slate-500">Match score</div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-500"
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default Suggestions;
