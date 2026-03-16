import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Input, Button } from '../../../shared/components'
import type { SearchParams } from '../types/ride.types'

interface SearchFormProps {
  onSearch: (data: SearchParams) => void
}

const SearchForm = ({ onSearch }: SearchFormProps) => {
  const [formData, setFormData] = useState<SearchParams>({
    departure: '',
    destination: '',
    date: '',
  })

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSearch(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Input
          label="Départ"
          name="departure"
          value={formData.departure}
          onChange={handleChange}
          placeholder="Ville de départ"
          required
        />
        <Input
          label="Destination"
          name="destination"
          value={formData.destination}
          onChange={handleChange}
          placeholder="Ville d'arrivée"
          required
        />
        <Input
          label="Date"
          name="date"
          type="date"
          value={formData.date}
          onChange={handleChange}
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
