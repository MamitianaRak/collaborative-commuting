import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { MatchesService } from './matches.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FindMatchesDto } from './dto/find-matches.dto';

@Controller('matches')
@UseGuards(JwtAuthGuard)
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Post('suggestions')
  async getSuggestions(@Request() req, @Body() query: FindMatchesDto) {
    const userId = req.user.sub;
    const matches = await this.matchesService.findMatches(query, userId);
    return {
      success: true,
      data: matches.map((m) => ({
        ride: m.ride,
        score: Math.round(m.score),
        proximityScore: Math.round(m.proximityScore),
        frequencyScore: Math.round(m.frequencyScore),
        driverRating: m.driverRating,
      })),
      total: matches.length,
    };
  }
}
