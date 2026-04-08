import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Search } from "lucide-react";

interface LocationPickerProps {
  label: string;
  value: string;
  onLocationChange: (name: string, coordinates: [number, number]) => void;
  onInputChange?: (name: string) => void;
  placeholder?: string;
  error?: string;
  inputTestId?: string;
  suggestionsTestId?: string;
}

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

const DEBOUNCE_MS = 500;

const LocationPicker = ({
  label,
  value,
  onLocationChange,
  onInputChange,
  placeholder,
  error,
  inputTestId,
  suggestionsTestId,
}: LocationPickerProps) => {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const searchAddress = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (q.length < 3) {
      setSuggestions([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/nominatim/search?format=json&q=${encodeURIComponent(q)}&limit=5&countrycodes=fr&accept-language=fr`,
        );
        const data: NominatimResult[] = await res.json();
        setSuggestions(data);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, DEBOUNCE_MS);
  }, []);

  const handleSelect = (result: NominatimResult) => {
    const name = result.display_name.split(",")[0];
    const coords: [number, number] = [
      parseFloat(result.lon),
      parseFloat(result.lat),
    ];
    setQuery(name);
    setSuggestions([]);
    onLocationChange(name, coords);
  };

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          {isSearching ? (
            <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
          ) : (
            <MapPin size={16} />
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const nextValue = e.target.value;
            setQuery(nextValue);
            onInputChange?.(nextValue);
            searchAddress(nextValue);
          }}
          placeholder={placeholder}
          data-testid={inputTestId}
          className={`w-full border rounded-lg pl-10 pr-10 py-2.5 ${
            error ? "border-red-500" : "border-gray-300"
          } focus:ring-2 focus:ring-primary-500 focus:border-transparent`}
        />
        <Search
          size={16}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
        />

        {suggestions.length > 0 && (
          <ul
            data-testid={suggestionsTestId}
            className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto"
          >
            {suggestions.map((s, i) => (
              <li
                key={i}
                className="px-3 py-2.5 hover:bg-primary-50 cursor-pointer text-sm border-b border-gray-50 last:border-0"
                onClick={() => handleSelect(s)}
              >
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate">{s.display_name}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

export default LocationPicker;
