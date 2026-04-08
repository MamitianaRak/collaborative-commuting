import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'

// Leaflet bundler workaround: default marker icons break with Vite/Webpack
const DefaultIcon = L.icon({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

interface LocationPickerProps {
  label: string
  value: string
  coordinates?: number[]
  onLocationChange: (name: string, coordinates: number[]) => void
  placeholder?: string
  error?: string
}

interface NominatimResult {
  display_name: string
  lat: string
  lon: string
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

const LocationPicker = ({ label, value, coordinates, onLocationChange, placeholder, error }: LocationPickerProps) => {
  const [query, setQuery] = useState(value)
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([])
  const [showMap, setShowMap] = useState(false)
  const [markerPos, setMarkerPos] = useState<[number, number] | null>(
    coordinates ? [coordinates[1], coordinates[0]] : null
  )

  useEffect(() => {
    setQuery(value)
  }, [value])

  const searchAddress = async (q: string) => {
    if (q.length < 3) {
      setSuggestions([])
      return
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&countrycodes=mg`
      )
      const data: NominatimResult[] = await res.json()
      setSuggestions(data)
    } catch {
      setSuggestions([])
    }
  }

  const handleSelect = (result: NominatimResult) => {
    const name = result.display_name.split(',')[0]
    const coords = [parseFloat(result.lon), parseFloat(result.lat)]
    setQuery(name)
    setMarkerPos([parseFloat(result.lat), parseFloat(result.lon)])
    setSuggestions([])
    onLocationChange(name, coords)
  }

  const handleMapClick = async (lat: number, lng: number) => {
    setMarkerPos([lat, lng])
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      )
      const data = await res.json()
      const name = data.display_name?.split(',')[0] || `${lat.toFixed(4)}, ${lng.toFixed(4)}`
      setQuery(name)
      onLocationChange(name, [lng, lat])
    } catch {
      onLocationChange(`${lat.toFixed(4)}, ${lng.toFixed(4)}`, [lng, lat])
    }
  }

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            searchAddress(e.target.value)
          }}
          placeholder={placeholder}
          className={`w-full border rounded-lg px-3 py-2 pr-10 ${error ? 'border-red-500' : 'border-gray-300'} focus:ring-2 focus:ring-primary-500 focus:border-transparent`}
        />
        <button
          type="button"
          onClick={() => setShowMap(!showMap)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600"
          title="Pick on map"
        >
          <MapPin size={18} />
        </button>

        {suggestions.length > 0 && (
          <ul className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto">
            {suggestions.map((s, i) => (
              <li
                key={i}
                className="px-3 py-2 hover:bg-primary-50 cursor-pointer text-sm"
                onClick={() => handleSelect(s)}
              >
                {s.display_name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}

      {showMap && (
        <div className="mt-2 rounded-lg overflow-hidden border border-gray-200" style={{ height: 250 }}>
          <MapContainer
            center={markerPos || [-18.8792, 47.5079]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onMapClick={handleMapClick} />
            {markerPos && <Marker position={markerPos} />}
          </MapContainer>
        </div>
      )}
    </div>
  )
}

export default LocationPicker
