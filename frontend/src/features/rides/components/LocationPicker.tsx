import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Search, X } from "lucide-react";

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
  const [isOpen, setIsOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const listboxId =
    suggestionsTestId ??
    `${label.toLowerCase().replace(/\s+/g, "-")}-suggestions`;

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const searchAddress = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (q.length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      setHasSearched(false);
      setApiError(null);
      setActiveIndex(-1);
      return;
    }

    setHasSearched(true);
    setApiError(null);
    setIsOpen(true);
    setActiveIndex(-1);

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&countrycodes=fr&accept-language=fr`,
        );

        if (!res.ok) {
          throw new Error("geocoding API error");
        }

        const data: NominatimResult[] = await res.json();
        setSuggestions(data);
        setActiveIndex(data.length > 0 ? 0 : -1);
        setApiError(null);
      } catch {
        setSuggestions([]);
        setApiError("Impossible de charger les suggestions. Reessayez.");
        setActiveIndex(-1);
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
    setApiError(null);
    setHasSearched(false);
    setIsOpen(false);
    setActiveIndex(-1);
    onLocationChange(name, coords);
  };

  const handleReset = () => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    setQuery("");
    setSuggestions([]);
    setIsOpen(false);
    setHasSearched(false);
    setApiError(null);
    setActiveIndex(-1);
    onInputChange?.("");
  };

  const showDropdown =
    isOpen &&
    (isSearching || suggestions.length > 0 || !!apiError || hasSearched);

  const showEmptyState =
    !isSearching && hasSearched && suggestions.length === 0 && !apiError;

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div ref={rootRef} className="relative">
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
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          onFocus={() => {
            if (query.length >= 3) {
              setIsOpen(true);
            }
          }}
          onChange={(e) => {
            const nextValue = e.target.value;
            setQuery(nextValue);
            onInputChange?.(nextValue);
            searchAddress(nextValue);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setIsOpen(false);
              setActiveIndex(-1);
              return;
            }

            if (!showDropdown || suggestions.length === 0) {
              return;
            }

            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((prev) =>
                prev >= suggestions.length - 1 ? 0 : prev + 1,
              );
            }

            if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((prev) =>
                prev <= 0 ? suggestions.length - 1 : prev - 1,
              );
            }

            if (e.key === "Enter" && activeIndex >= 0) {
              e.preventDefault();
              handleSelect(suggestions[activeIndex]);
            }
          }}
          placeholder={placeholder}
          data-testid={inputTestId}
          className={`w-full border rounded-lg pl-10 pr-10 py-2.5 bg-white text-gray-900 placeholder-gray-500 ${
            error ? "border-red-500" : "border-gray-300"
          } focus:ring-2 focus:ring-primary-500 focus:border-transparent`}
        />
        {query ? (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Effacer le champ"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X size={16} />
          </button>
        ) : (
          <Search
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
        )}

        {showDropdown && (
          <ul
            id={listboxId}
            data-testid={suggestionsTestId}
            role="listbox"
            className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto"
          >
            {suggestions.map((s, i) => (
              <li
                key={i}
                id={`${listboxId}-option-${i}`}
                role="option"
                aria-selected={activeIndex === i}
                className={`px-3 py-2.5 cursor-pointer text-sm text-gray-900 border-b border-gray-50 last:border-0 ${
                  activeIndex === i ? "bg-primary-50" : "hover:bg-primary-50"
                }`}
                onClick={() => handleSelect(s)}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate">{s.display_name}</span>
                </div>
              </li>
            ))}

            {showEmptyState && (
              <li
                className="px-3 py-2.5 text-sm text-gray-600"
                aria-live="polite"
              >
                Aucune suggestion trouvee.
              </li>
            )}

            {apiError && (
              <li
                className="px-3 py-2.5 text-sm text-red-600"
                aria-live="assertive"
              >
                {apiError}
              </li>
            )}
          </ul>
        )}
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

export default LocationPicker;
