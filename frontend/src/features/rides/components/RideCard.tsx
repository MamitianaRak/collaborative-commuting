import { Link } from 'react-router-dom'
import { MapPin, User } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Card } from '../../../shared/components'
import type { Ride } from '../types/ride.types'

interface RideCardProps {
  ride: Ride
}

const RideCard = ({ ride }: RideCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <MapPin size={18} className="text-primary-600" />
            <span className="font-semibold text-gray-800">{ride.departure}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <span>{ride.destination}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-primary-600">{ride.price}€</div>
          <div className="text-sm text-gray-500">par personne</div>
        </div>
      </div>

      <div className="border-t pt-4 mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <span>
              {ride.date && format(new Date(ride.date), 'dd MMM yyyy', { locale: fr })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>{ride.time}</span>
          </div>
          <div className="flex items-center gap-2">
            <span>{ride.availableSeats} places</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
            <User size={18} className="text-primary-600" />
          </div>
          <div>
            <div className="font-medium">{ride.driver ? `${ride.driver.firstName} ${ride.driver.lastName}` : 'Conducteur'}</div>
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <span>{ride.driver?.rating || '5.0'}</span>
            </div>
          </div>
        </div>
        <Link to={`/rides/${ride._id}`} className="btn-primary">
          Voir détails
        </Link>
      </div>
    </Card>
  )
}

export default RideCard
