import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Document, Types } from 'mongoose';
import { FindMatchesDto } from './dto';

interface Ride extends Document {
  driver: Types.ObjectId;
  departure: string;
  destination: string;
  departureLocation?: {
    type: string;
    coordinates: number[];
  };
  destinationLocation?: {
    type: string;
    coordinates: number[];
  };
  date: Date;
  time: string;
  totalSeats: number;
  price: number;
  description?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

interface RideMatch {
  ride: Ride;
  score: number;
  proximityScore: number;
  frequencyScore: number;
  driverRating: number;
}

@Injectable()
export class MatchesService {
  private readonly logger = new Logger(MatchesService.name);
  private readonly EARTH_RADIUS_KM = 6371;

  constructor(@InjectModel('Ride') private readonly rideModel: Model<Ride>) {}

  /**
   * Calcule la distance entre deux points en utilisant la formule Haversine
   * @param lat1 latitude point 1
   * @param lon1 longitude point 1
   * @param lat2 latitude point 2
   * @param lon2 longitude point 2
   * @returns distance en km
   */
  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return this.EARTH_RADIUS_KM * c;
  }

  /**
   * Score de proximité: plus proche = plus haut score
   * Distance <= 1km = 100, distance >= threshold = 0
   */
  private calculateProximityScore(
    distance: number,
    thresholdKm: number = 50,
  ): number {
    if (distance <= 1) return 100;
    if (distance >= thresholdKm) return 0;
    return Math.max(0, 100 - (distance / thresholdKm) * 100);
  }

  /**
   * Trouve les trajets correspondants basés sur proximité + fréquence
   */
  async findMatches(query: FindMatchesDto, userId: string): Promise<RideMatch[]> {
    const proximityThreshold = query.proximityThreshold || 50;
    const maxResults = query.maxResults || 10;

    // Récupérer tous les trajets futurs (pas du user, actifs, et dans le futur)
    const futureRides = await this.rideModel
      .find({
        driver: { $ne: userId },
        status: { $in: ['pending', 'confirmed'] },
        date: { $gte: new Date() },
        departureLocation: { $exists: true },
        destinationLocation: { $exists: true },
      })
      .populate('driver', 'rating ratingCount firstName lastName')
      .sort({ date: 1 });

    if (!futureRides.length) {
      this.logger.log('Aucun trajet trouvé');
      return [];
    }

    // Score chaque trajet
    const matches: RideMatch[] = [];

    for (const ride of futureRides) {
      const [departureLat, departureLon] = ride.departureLocation.coordinates;
      const [destinationLat, destinationLon] = ride.destinationLocation.coordinates;

      // Distance de proximité
      const departureDist = this.haversineDistance(
        query.departureLatitude,
        query.departureLongitude,
        departureLat,
        departureLon,
      );

      const destinationDist = this.haversineDistance(
        query.destinationLatitude,
        query.destinationLongitude,
        destinationLat,
        destinationLon,
      );

      // Si trop loin, ignorer
      if (departureDist > proximityThreshold || destinationDist > proximityThreshold) {
        continue;
      }

      // Scoring de proximité: moyenne des deux distances
      const proximityScore = (
        this.calculateProximityScore(departureDist, proximityThreshold) +
        this.calculateProximityScore(destinationDist, proximityThreshold)
      ) / 2;

      // Fréquence: compter trajets similaires (mêmes localités approximativement)
      const similarRides = await this.rideModel.countDocuments({
        $where: `
          this.departureLocation.coordinates[0] >= ${departureLat - 0.05} &&
          this.departureLocation.coordinates[0] <= ${departureLat + 0.05} &&
          this.departureLocation.coordinates[1] >= ${departureLon - 0.05} &&
          this.departureLocation.coordinates[1] <= ${departureLon + 0.05} &&
          this.destinationLocation.coordinates[0] >= ${destinationLat - 0.05} &&
          this.destinationLocation.coordinates[0] <= ${destinationLat + 0.05} &&
          this.destinationLocation.coordinates[1] >= ${destinationLon - 0.05} &&
          this.destinationLocation.coordinates[1] <= ${destinationLon + 0.05}
        `,
      });

      const frequencyScore = Math.min(100, similarRides * 10); // 10 points par trajet similaire, max 100

      // Rating du driver
      const driver = ride.driver as unknown as { rating?: number };
      const driverRating = typeof driver?.rating === 'number' ? driver.rating : 0;
      const driverRatingScore = driverRating * 10; // 0-50 points (rating 0-5)

      // Score total pondéré: 50% proximité + 30% fréquence + 20% rating
      const totalScore =
        proximityScore * 0.5 + frequencyScore * 0.3 + driverRatingScore * 0.2;

      matches.push({
        ride,
        score: totalScore,
        proximityScore,
        frequencyScore,
        driverRating: driverRating,
      });
    }

    // Trier par score descendant et limiter
    return matches.sort((a, b) => b.score - a.score).slice(0, maxResults);
  }
}
