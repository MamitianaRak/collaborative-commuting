import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PeerUser, PeerResponse } from './interfaces/peer-user.interface';
import { RegisterPeerDto } from './dto/register-peer.dto';

@Injectable()
export class PeerService {
  private readonly logger = new Logger(PeerService.name);

  private readonly connectedPeers = new Map<string, PeerUser>();
  private readonly userToPeer = new Map<string, string>();

  async registerPeer(registerPeerDto: RegisterPeerDto): Promise<PeerResponse> {
    const { peerId, userId, username, isDriver } = registerPeerDto;

    const oldPeerId = this.userToPeer.get(userId);
    const isReconnection = !!oldPeerId && oldPeerId !== peerId;

    if (isReconnection && this.connectedPeers.has(oldPeerId)) {
      this.connectedPeers.delete(oldPeerId);
      this.logger.log(`Reconnection detected: userId=${userId}, oldPeerId=${oldPeerId}`);
    }

    const existingPeer = isReconnection
      ? this.connectedPeers.get(oldPeerId!)
      : null;

    const peerUser: PeerUser = {
      peerId,
      userId,
      username,
      isDriver: isDriver || false,
      connectedAt: existingPeer?.connectedAt || new Date(),
      lastReconnectedAt: isReconnection ? new Date() : undefined,
      reconnectionCount: existingPeer
        ? (existingPeer.reconnectionCount || 0) + 1
        : 0,
    };

    this.connectedPeers.set(peerId, peerUser);
    this.userToPeer.set(userId, peerId);

    this.logger.log(`Peer registered: peerId=${peerId}, userId=${userId} (total: ${this.connectedPeers.size})`);

    return {
      success: true,
      message: isReconnection ? 'Peer reconnected successfully' : 'Peer registered successfully',
      data: peerUser,
      isReconnection,
      oldPeerId: isReconnection ? oldPeerId : undefined,
    };
  }

  async disconnectPeer(peerId: string): Promise<PeerResponse> {
    if (!this.connectedPeers.has(peerId)) {
      throw new NotFoundException('Peer not found');
    }

    const peer = this.connectedPeers.get(peerId);
    this.connectedPeers.delete(peerId);

    if (peer && this.userToPeer.get(peer.userId) === peerId) {
      this.userToPeer.delete(peer.userId);
    }

    this.logger.log(`Peer disconnected: peerId=${peerId}, userId=${peer?.userId} (total: ${this.connectedPeers.size})`);

    return {
      success: true,
      message: 'Peer disconnected successfully',
      userId: peer?.userId,
    };
  }

  async getPeerById(peerId: string): Promise<PeerResponse> {
    const peer = this.connectedPeers.get(peerId);

    if (!peer) {
      throw new NotFoundException('Peer not found');
    }

    return {
      success: true,
      data: peer,
    };
  }

  async getAllPeers(): Promise<PeerResponse<PeerUser[]>> {
    const peers = Array.from(this.connectedPeers.values());

    return {
      success: true,
      count: peers.length,
      data: peers,
    };
  }

  async getPeerByUserId(userId: string): Promise<PeerResponse> {
    const peer = Array.from(this.connectedPeers.values()).find(
      (p) => p.userId === userId,
    );

    if (!peer) {
      throw new NotFoundException('Peer not found for this user');
    }

    return {
      success: true,
      data: peer,
    };
  }
}
