import api from "../../../shared/config/api.config";
import type {
  MatchQuery,
  MatchSuggestion,
  MatchSuggestionsResponse,
} from "../types/match.types";

export const matchService = {
  getSuggestions: async (payload: MatchQuery): Promise<MatchSuggestion[]> => {
    const response = await api.post<MatchSuggestionsResponse>(
      "matches/suggestions",
      payload,
    );
    return response.data.data;
  },
};
