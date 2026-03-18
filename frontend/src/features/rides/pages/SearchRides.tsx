import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import SearchForm from '../components/SearchForm'
import RideCard from '../components/RideCard'
import { Loading } from '../../../shared/components'
import { rideService } from '../services/ride.service'
import type { Ride } from '../types/ride.types'
import type { SearchParams } from '../zod-schemas/ride.schemas'

const SearchRides = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [rides, setRides] = useState<Ride[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const searchRides = async (params: SearchParams) => {
    setLoading(true)
    setError('')
    try {
      const data = await rideService.searchRides(params)
      setRides(data)
    } catch (err) {
      setError('Erreur lors de la recherche')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (formData: SearchParams) => {
    setSearchParams(formData as Record<string, string>)
    searchRides(formData)
  }

  useEffect(() => {
    const params = Object.fromEntries(searchParams.entries()) as SearchParams
    if (Object.keys(params).length > 0) {
      searchRides(params)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Rechercher un trajet</h1>

      <div className="mb-8">
        <SearchForm onSearch={handleSearch} />
      </div>

      {loading && <Loading />}

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && rides.length === 0 && (
        <div className="text-center py-12">
          <div className="flex justify-center mb-4"><Search size={48} className="text-gray-300" /></div>
          <p className="text-xl text-gray-600">
            Aucun trajet trouvé. Essayez avec d&apos;autres critères.
          </p>
        </div>
      )}

      {!loading && rides.length > 0 && (
        <div>
          <p className="text-gray-600 mb-4">
            {rides.length} trajet{rides.length > 1 ? 's' : ''} trouvé{rides.length > 1 ? 's' : ''}
          </p>
          <div className="grid gap-6">
            {rides.map((ride) => (
              <RideCard key={ride._id} ride={ride} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default SearchRides
