import type { Ride } from "../../rides/types/ride.types";

export interface MatchSuggestion {
  ride: Ride;
  score: number;
  proximityScore: number;
  frequencyScore: number;
  driverRating: number;
}

export interface MatchSuggestionsResponse {
  success: boolean;
  data: MatchSuggestion[];
  total: number;
}

export interface MatchQuery {
  departureLatitude: number;
  departureLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
  proximityThreshold?: number;
  maxResults?: number;
}
