import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlledInput, Button } from '../../../shared/components'
import { searchRideSchema, type SearchParams } from '../zod-schemas/ride.schemas'

interface SearchFormProps {
  onSearch: (data: SearchParams) => void
}

const SearchForm = ({ onSearch }: SearchFormProps) => {
  const {
    control,
    handleSubmit,
  } = useForm<SearchParams>({
    resolver: zodResolver(searchRideSchema),
    defaultValues: { departure: '', destination: '', date: '' },
  })

  const onSubmit = (data: SearchParams) => {
    onSearch(data)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-lg p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ControlledInput
          control={control}
          name="departure"
          label="Départ"
          placeholder="Ville de départ"
          required
        />
        <ControlledInput
          control={control}
          name="destination"
          label="Destination"
          placeholder="Ville d'arrivée"
          required
        />
        <ControlledInput
          control={control}
          name="date"
          label="Date"
          type="date"
          required
        />
      </div>
      <div className="mt-4 flex justify-center">
        <Button type="submit" size="lg" className="w-full md:w-auto">
           Rechercher
        </Button>
      </div>
    </form>
  )
}

export default SearchForm
