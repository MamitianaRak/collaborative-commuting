import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import {
  PeerUser,
  PeerReconnectionEvent,
} from "./interfaces/peer-user.interface";
import { RegisterPeerDto } from "./dto/register-peer.dto";

@Injectable()
export class PeerService {
  private readonly logger = new Logger(PeerService.name);

  // Store temporaire pour les utilisateurs connectés (à remplacer par Redis en production)
  private connectedPeers = new Map<string, PeerUser>();
  // Mapping userId --> peerId actuel (pour retrouver un peer après reconnexion)
  private userToPeer = new Map<string, string>();

  async registerPeer(registerPeerDto: RegisterPeerDto) {
    const { peerId, userId, username, isDriver } = registerPeerDto;

    // Vérifier si l'utilisateur était déjà connecté avec un autre peerId
    const oldPeerId = this.userToPeer.get(userId);
    const isReconnection = !!oldPeerId && oldPeerId !== peerId;

    // Si reconnexion, supprimer l'ancien peer
    if (isReconnection && this.connectedPeers.has(oldPeerId)) {
      this.connectedPeers.delete(oldPeerId);
      this.logger.log(`Reconnexion détectée: userId=${userId}, ancien peerId=${oldPeerId}`);
    }

    const existingPeer = isReconnection
      ? this.connectedPeers.get(oldPeerId)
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

    this.logger.log(`Peer enregistré: peerId=${peerId}, userId=${userId} (total: ${this.connectedPeers.size})`);

    return {
      success: true,
      message: isReconnection
        ? "Peer reconnecté avec succès"
        : "Peer enregistré avec succès",
      data: peerUser,
      isReconnection,
      oldPeerId: isReconnection ? oldPeerId : undefined,
    };
  }

  async disconnectPeer(peerId: string) {
    if (!this.connectedPeers.has(peerId)) {
      throw new NotFoundException("Peer non trouvé");
    }

    const peer = this.connectedPeers.get(peerId);
    this.connectedPeers.delete(peerId);

    // Supprimer le mapping userId --> peerId seulement si c'est le peerId actuel
    if (peer && this.userToPeer.get(peer.userId) === peerId) {
      this.userToPeer.delete(peer.userId);
    }

    this.logger.log(`Peer déconnecté: peerId=${peerId}, userId=${peer?.userId} (total: ${this.connectedPeers.size})`);

    return {
      success: true,
      message: "Peer déconnecté avec succès",
      userId: peer?.userId,
    };
  }

  async getPeerById(peerId: string) {
    const peer = this.connectedPeers.get(peerId);

    if (!peer) {
      throw new NotFoundException("Peer non trouvé");
    }

    return {
      success: true,
      data: peer,
    };
  }

  async getAllPeers() {
    const peers = Array.from(this.connectedPeers.values());

    return {
      success: true,
      count: peers.length,
      data: peers,
    };
  }

  async getPeerByUserId(userId: string) {
    const peer = Array.from(this.connectedPeers.values()).find(
      (p) => p.userId === userId,
    );

    if (!peer) {
      throw new NotFoundException("Peer non trouvé pour cet utilisateur");
    }

    return {
      success: true,
      data: peer,
    };
  }
}
