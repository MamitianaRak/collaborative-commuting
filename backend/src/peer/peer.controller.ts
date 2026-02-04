import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { PeerService } from "./peer.service";
import { RegisterPeerDto } from "./dto/register-peer.dto";

@Controller("peer")
export class PeerController {
  constructor(private readonly peerService: PeerService) {}

  /**
   * Enregistrer un nouveau peer connecté
   * POST /api/peer/register
   */
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerPeerDto: RegisterPeerDto) {
    return this.peerService.registerPeer(registerPeerDto);
  }

  /**
   * Déconnecter un peer
   * DELETE /api/peer/disconnect/:peerId
   */
  @Delete("disconnect/:peerId")
  async disconnect(@Param("peerId") peerId: string) {
    return this.peerService.disconnectPeer(peerId);
  }

  /**
   * Récupérer un peer par son ID
   * GET /api/peer/:peerId
   */
  @Get(":peerId")
  async getPeerById(@Param("peerId") peerId: string) {
    return this.peerService.getPeerById(peerId);
  }

  /**
   * Récupérer tous les peers connectés
   * GET /api/peer/list/all
   */
  @Get("list/all")
  async getAllPeers() {
    return this.peerService.getAllPeers();
  }

  /**
   * Trouver le peer d'un utilisateur spécifique
   * GET /api/peer/user/:userId
   */
  @Get("user/:userId")
  async getPeerByUserId(@Param("userId") userId: string) {
    return this.peerService.getPeerByUserId(userId);
  }
}
