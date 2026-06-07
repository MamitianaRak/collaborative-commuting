import { Injectable, NotFoundException, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PeerUser, PeerResponse } from './interfaces/peer-user.interface';
import { RegisterPeerDto } from './dto/register-peer.dto';
import { PeerMapping, PeerMappingDocument } from './schemas/peer-mapping.schema';

@Injectable()
export class PeerService implements OnModuleInit {
  private readonly logger = new Logger(PeerService.name);

  private readonly connectedPeers = new Map<string, PeerUser>();
  private readonly userToPeer = new Map<string, string>();

  constructor(
    @InjectModel(PeerMapping.name)
    private readonly peerMappingModel: Model<PeerMappingDocument>,
  ) {}

  async onModuleInit() {
    const activePeers = await this.peerMappingModel.find({ isConnected: true }).exec();
    for (const p of activePeers) {
      const peerUser: PeerUser = {
        peerId: p.peerId,
        userId: p.userId,
        username: p.username,
        isDriver: p.isDriver,
        connectedAt: p.connectedAt,
        lastReconnectedAt: p.lastReconnectedAt,
        reconnectionCount: p.reconnectionCount,
      };
      this.connectedPeers.set(p.peerId, peerUser);
      this.userToPeer.set(p.userId, p.peerId);
    }
    this.logger.log(`Loaded ${activePeers.length} active peers from DB`);
  }

  async registerPeer(registerPeerDto: RegisterPeerDto): Promise<PeerResponse> {
    const { peerId, userId, username, isDriver } = registerPeerDto;

    const oldPeerId = this.userToPeer.get(userId);
    const isReconnection = !!oldPeerId && oldPeerId !== peerId;

    if (isReconnection && this.connectedPeers.has(oldPeerId)) {
      this.connectedPeers.delete(oldPeerId);
      await this.peerMappingModel.updateOne({ peerId: oldPeerId }, { isConnected: false });
      this.logger.log(`Reconnection detected: userId=${userId}, oldPeerId=${oldPeerId}`);
    }

    const existingPeer = isReconnection ? this.connectedPeers.get(oldPeerId!) : null;

    const peerUser: PeerUser = {
      peerId,
      userId,
      username,
      isDriver: isDriver || false,
      connectedAt: existingPeer?.connectedAt || new Date(),
      lastReconnectedAt: isReconnection ? new Date() : undefined,
      reconnectionCount: existingPeer ? (existingPeer.reconnectionCount || 0) + 1 : 0,
    };

    this.connectedPeers.set(peerId, peerUser);
    this.userToPeer.set(userId, peerId);

    await this.peerMappingModel.findOneAndUpdate(
      { userId },
      {
        peerId,
        username,
        isDriver: isDriver || false,
        isConnected: true,
        connectedAt: peerUser.connectedAt,
        lastReconnectedAt: peerUser.lastReconnectedAt,
        reconnectionCount: peerUser.reconnectionCount,
      },
      { upsert: true, new: true },
    );

    this.logger.log(
      `Peer registered: peerId=${peerId}, userId=${userId} (total: ${this.connectedPeers.size})`,
    );

    return {
      success: true,
      message: isReconnection ? 'Peer reconnected successfully' : 'Peer registered successfully',
      data: peerUser,
      isReconnection,
      oldPeerId: isReconnection ? oldPeerId : undefined,
    };
  }

  async disconnectPeer(peerId: string): Promise<PeerResponse> {
    const peer = this.connectedPeers.get(peerId);

    if (!peer) {
      const dbPeer = await this.peerMappingModel.findOne({ peerId }).exec();
      if (!dbPeer) throw new NotFoundException('Peer not found');
    }

    this.connectedPeers.delete(peerId);

    if (peer && this.userToPeer.get(peer.userId) === peerId) {
      this.userToPeer.delete(peer.userId);
    }

    await this.peerMappingModel.updateOne({ peerId }, { isConnected: false });

    this.logger.log(
      `Peer disconnected: peerId=${peerId}, userId=${peer?.userId} (total: ${this.connectedPeers.size})`,
    );

    return {
      success: true,
      message: 'Peer disconnected successfully',
      userId: peer?.userId,
    };
  }

  async getPeerById(peerId: string): Promise<PeerResponse> {
    const peer = this.connectedPeers.get(peerId);
    if (peer) return { success: true, data: peer };

    const dbPeer = await this.peerMappingModel.findOne({ peerId, isConnected: true }).exec();
    if (!dbPeer) throw new NotFoundException('Peer not found');

    return {
      success: true,
      data: {
        peerId: dbPeer.peerId,
        userId: dbPeer.userId,
        username: dbPeer.username,
        isDriver: dbPeer.isDriver,
        connectedAt: dbPeer.connectedAt,
        lastReconnectedAt: dbPeer.lastReconnectedAt,
        reconnectionCount: dbPeer.reconnectionCount,
      },
    };
  }

  async getAllPeers(): Promise<PeerResponse<PeerUser[]>> {
    const peers = Array.from(this.connectedPeers.values());
    return { success: true, count: peers.length, data: peers };
  }

  async getPeerByUserId(userId: string): Promise<PeerResponse> {
    const peerId = this.userToPeer.get(userId);
    if (peerId) {
      const peer = this.connectedPeers.get(peerId);
      if (peer) return { success: true, data: peer };
    }

    const dbPeer = await this.peerMappingModel.findOne({ userId, isConnected: true }).exec();
    if (!dbPeer) throw new NotFoundException('Peer not found for this user');

    const peerUser: PeerUser = {
      peerId: dbPeer.peerId,
      userId: dbPeer.userId,
      username: dbPeer.username,
      isDriver: dbPeer.isDriver,
      connectedAt: dbPeer.connectedAt,
      lastReconnectedAt: dbPeer.lastReconnectedAt,
      reconnectionCount: dbPeer.reconnectionCount,
    };

    this.connectedPeers.set(dbPeer.peerId, peerUser);
    this.userToPeer.set(userId, dbPeer.peerId);

    return { success: true, data: peerUser };
  }
}
