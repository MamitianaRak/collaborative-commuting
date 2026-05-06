import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MapPin, Search, X } from "lucide-react-native";
import { colors } from "../../../shared/theme";

interface LocationSuggestion {
  display_name: string;
  lat: string;
  lon: string;
}

interface LocationPickerProps {
  label: string;
  value: string;
  onLocationChange: (name: string, coordinates: [number, number]) => void;
  onInputChange?: (name: string) => void;
  placeholder?: string;
  error?: string;
}

const DEBOUNCE_MS = 500;
const NOMINATIM_ENDPOINT =
  "https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=fr&q=";
const NOMINATIM_USER_AGENT = "CovoitHub/1.0 (mobile)";

export const LocationPicker: React.FC<LocationPickerProps> = ({
  label,
  value,
  onLocationChange,
  onInputChange,
  placeholder,
  error,
}) => {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const searchAddress = (nextQuery: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (nextQuery.trim().length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      setHasSearched(false);
      setApiError(null);
      return;
    }

    setHasSearched(true);
    setApiError(null);
    setIsOpen(true);

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await globalThis.fetch(
          `${NOMINATIM_ENDPOINT}${encodeURIComponent(nextQuery)}`,
          {
            headers: {
              Accept: "application/json",
              "Accept-Language": "fr",
              "User-Agent": NOMINATIM_USER_AGENT,
            },
          }
        );

        if (!response.ok) {
          throw new Error("geocoding API error");
        }

        const data: LocationSuggestion[] = await response.json();
        setSuggestions(data);
        setApiError(null);
      } catch {
        setSuggestions([]);
        setApiError("Impossible de charger les suggestions.");
      } finally {
        setIsSearching(false);
      }
    }, DEBOUNCE_MS);
  };

  const handleChange = (nextValue: string) => {
    setQuery(nextValue);
    onInputChange?.(nextValue);
    searchAddress(nextValue);
  };

  const handleSelect = (result: LocationSuggestion) => {
    const name = result.display_name.split(",")[0] || result.display_name;
    const coordinates: [number, number] = [
      Number.parseFloat(result.lon),
      Number.parseFloat(result.lat),
    ];

    setQuery(name);
    setSuggestions([]);
    setApiError(null);
    setHasSearched(false);
    setIsOpen(false);
    onLocationChange(name, coordinates);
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
    onInputChange?.("");
  };

  const showDropdown =
    isOpen &&
    (isSearching || suggestions.length > 0 || !!apiError || hasSearched);
  const showEmptyState =
    !isSearching && hasSearched && suggestions.length === 0 && !apiError;

  const emptyMessage = useMemo(() => "Aucune suggestion trouvée.", []);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View style={[styles.inputWrapper, error && styles.inputWrapperError]}>
        <View style={styles.leftIcon}>
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.primary[600]} />
          ) : (
            <MapPin size={16} color={colors.gray[400]} />
          )}
        </View>

        <TextInput
          value={query}
          onChangeText={handleChange}
          onFocus={() => {
            if (query.trim().length >= 3) {
              setIsOpen(true);
            }
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.gray[400]}
          style={styles.input}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />

        {query ? (
          <Pressable
            onPress={handleReset}
            accessibilityLabel={`Effacer ${label}`}
          >
            <X size={16} color={colors.gray[400]} />
          </Pressable>
        ) : (
          <Search size={16} color={colors.gray[400]} />
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {showDropdown && (
        <View style={styles.dropdown}>
          {isSearching ? (
            <Text style={styles.dropdownStatus}>Recherche en cours...</Text>
          ) : apiError ? (
            <Text style={styles.dropdownStatusError}>{apiError}</Text>
          ) : showEmptyState ? (
            <Text style={styles.dropdownStatus}>{emptyMessage}</Text>
          ) : (
            <View>
              {suggestions.map((item, index) => (
                <Pressable
                  key={`${item.lon}-${item.lat}-${index}`}
                  style={styles.suggestionItem}
                  onPress={() => handleSelect(item)}
                >
                  <MapPin size={14} color={colors.gray[400]} />
                  <Text style={styles.suggestionText} numberOfLines={2}>
                    {item.display_name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[700],
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  inputWrapperError: {
    borderColor: colors.danger,
  },
  leftIcon: {
    width: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    color: colors.gray[900],
    fontSize: 16,
    paddingVertical: 0,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 6,
  },
  dropdown: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  dropdownStatus: {
    color: colors.gray[500],
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownStatusError: {
    color: colors.danger,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  suggestionText: {
    flex: 1,
    color: colors.gray[800],
    fontSize: 14,
    lineHeight: 20,
  },
});
