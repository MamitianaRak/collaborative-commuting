import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { PeerService } from "./peer.service";
import { RegisterPeerDto } from "./dto/register-peer.dto";
import { Auth, CurrentUser } from "../auth/decorators";

@Controller("peer")
export class PeerController {
  private readonly logger = new Logger(PeerController.name);

  constructor(private readonly peerService: PeerService) {}

  @Auth()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() registerPeerDto: RegisterPeerDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`POST register peer: userId=${userId}, peerId=${registerPeerDto.peerId}`);
    return this.peerService.registerPeer(registerPeerDto);
  }

  @Auth()
  @Delete("disconnect/:peerId")
  async disconnect(@Param("peerId") peerId: string) {
    this.logger.log(`DELETE disconnect peer: ${peerId}`);
    return this.peerService.disconnectPeer(peerId);
  }

  @Get(":peerId")
  async getPeerById(@Param("peerId") peerId: string) {
    this.logger.log(`GET peer: ${peerId}`);
    return this.peerService.getPeerById(peerId);
  }

  @Get("list/all")
  async getAllPeers() {
    this.logger.log("GET all peers");
    return this.peerService.getAllPeers();
  }

  @Get("user/:userId")
  async getPeerByUserId(@Param("userId") userId: string) {
    this.logger.log(`GET peer by userId: ${userId}`);
    return this.peerService.getPeerByUserId(userId);
  }
}
