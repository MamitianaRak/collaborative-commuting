import { useForm } from "react-hook-form";
import { Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ControlledInput, Button } from "../../../shared/components";
import {
  searchRideSchema,
  type SearchParams,
} from "../zod-schemas/ride.schemas";
import LocationPicker from "./LocationPicker";

interface SearchFormProps {
  onSearch: (data: SearchParams) => void;
}

const SearchForm = ({ onSearch }: SearchFormProps) => {
  const { control, handleSubmit } = useForm<SearchParams>({
    resolver: zodResolver(searchRideSchema),
    defaultValues: { departure: "", destination: "", date: "" },
  });

  const onSubmit = (data: SearchParams) => {
    onSearch(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white rounded-lg shadow-lg p-6"
      data-testid="search-form"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Controller
          control={control}
          name="departure"
          render={({ field: { value, onChange } }) => (
            <LocationPicker
              label="Départ"
              value={value}
              inputTestId="search-departure-input"
              suggestionsTestId="search-departure-suggestions"
              placeholder="Ville de départ"
              onInputChange={onChange}
              onLocationChange={(name) => onChange(name)}
            />
          )}
        />
        <Controller
          control={control}
          name="destination"
          render={({ field: { value, onChange } }) => (
            <LocationPicker
              label="Destination"
              value={value}
              inputTestId="search-destination-input"
              suggestionsTestId="search-destination-suggestions"
              placeholder="Ville d'arrivée"
              onInputChange={onChange}
              onLocationChange={(name) => onChange(name)}
            />
          )}
        />
        <ControlledInput
          control={control}
          name="date"
          label="Date"
          type="date"
          data-testid="search-date-input"
          required
        />
      </div>
      <div className="mt-4 flex justify-center">
        <Button
          type="submit"
          size="lg"
          className="w-full md:w-auto"
          data-testid="search-submit-button"
        >
          Rechercher
        </Button>
      </div>
    </form>
  );
};

export default SearchForm;
