import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import RideCard from './RideCard'
import type { Ride } from '../types/ride.types'

const baseRide: Ride = {
  _id: 'ride-1',
  departure: 'Antananarivo',
  destination: 'Antsirabe',
  date: '2026-04-10T08:00:00.000Z',
  time: '08:00',
  availableSeats: 3,
  price: 15000,
  status: 'active',
  driver: {
    _id: 'user-1',
    firstName: 'Jean',
    lastName: 'Dupont',
    rating: 4.5,
  },
}

const renderRideCard = (ride: Ride) =>
  render(
    <BrowserRouter>
      <RideCard ride={ride} />
    </BrowserRouter>
  )

describe('RideCard', () => {
  it('should render departure and destination', () => {
    renderRideCard(baseRide)

    expect(screen.getByText('Antananarivo')).toBeInTheDocument()
    expect(screen.getByText('Antsirabe')).toBeInTheDocument()
  })

  it('should render price with euro symbol', () => {
    renderRideCard(baseRide)

    expect(screen.getByText('15000€')).toBeInTheDocument()
  })

  it('should render driver name and rating', () => {
    renderRideCard(baseRide)

    expect(screen.getByText('Jean Dupont')).toBeInTheDocument()
    expect(screen.getByText('4.5')).toBeInTheDocument()
  })

  it('should render available seats', () => {
    renderRideCard(baseRide)

    expect(screen.getByText('3 places')).toBeInTheDocument()
  })

  it('should show "En route" badge when isImmediate is true', () => {
    renderRideCard({ ...baseRide, isImmediate: true })

    expect(screen.getByText('En route')).toBeInTheDocument()
  })

  it('should NOT show "En route" badge when isImmediate is false', () => {
    renderRideCard({ ...baseRide, isImmediate: false })

    expect(screen.queryByText('En route')).not.toBeInTheDocument()
  })

  it('should link to ride details page', () => {
    renderRideCard(baseRide)

    const link = screen.getByText('Voir détails')
    expect(link).toHaveAttribute('href', '/rides/ride-1')
  })

  it('should show fallback driver name when driver is undefined', () => {
    renderRideCard({ ...baseRide, driver: undefined })

    expect(screen.getByText('Conducteur')).toBeInTheDocument()
  })
})
