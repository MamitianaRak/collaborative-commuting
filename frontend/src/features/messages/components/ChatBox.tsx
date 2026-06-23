import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { ChatMessage, ChatInput } from './index';
import type { P2PMessage } from '../hooks';
import './ChatBox.css';

// Fix Leaflet default marker icon (webpack/vite asset issue)
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, shadowUrl: markerShadow });

/** Keeps the map centred on the latest driver position */
function MapViewUpdater({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position, map.getZoom());
  }, [map, position]);
  return null;
}

interface ChatBoxProps {
  remotePeerId: string;
  messages: P2PMessage[];
  onSendMessage: (content: string) => void;
  connected: boolean;
  myPeerId: string;
  isLoading?: boolean;
  driverPosition?: [number, number] | null;
  rideCompleted?: boolean;
  partnerName?: string;
}

export function ChatBox({
  remotePeerId,
  messages,
  onSendMessage,
  connected,
  myPeerId,
  isLoading = false,
  driverPosition = null,
  rideCompleted = false,
  partnerName,
}: ChatBoxProps) {
  if (!remotePeerId || !connected) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 p-4">
        <div className="text-center">
          <p className="mb-4">
            {!connected ? 'Connexion au serveur…' : 'Sélectionnez une conversation pour commencer'}
          </p>
          {myPeerId && !remotePeerId && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Partagez votre ID avec votre interlocuteur :</p>
              <code className="text-xs bg-white p-2 block rounded border border-gray-200">
                {myPeerId}
              </code>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-gray-50 h-full w-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-base flex-shrink-0">
          {partnerName ? partnerName.charAt(0).toUpperCase() : '?'}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-gray-900 leading-tight">
            {partnerName || remotePeerId.slice(0, 12) + '...'}
          </h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
            <span className="text-xs text-green-600 font-medium">Connecté</span>
          </div>
        </div>
      </div>

      {/* Ride Completed Banner */}
      {rideCompleted && (
        <div className="px-4 py-3 bg-green-100 border-b border-green-200 text-green-800 text-sm font-medium text-center">
          Le trajet est terminé. Merci d'avoir covoituré !
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 messages-scrollbar">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-bold text-blue-400">
                {partnerName ? partnerName.charAt(0).toUpperCase() : '?'}
              </span>
            </div>
            <p className="font-medium text-gray-500">
              {partnerName
                ? `Commencez la conversation avec ${partnerName}`
                : 'Aucun message pour l\'instant'}
            </p>
            <p className="text-sm mt-1">Envoyez votre premier message</p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              content={msg.content}
              isOwn={msg.sender === myPeerId}
              timestamp={msg.timestamp}
              senderName={msg.sender === myPeerId ? 'Vous' : (partnerName || 'Interlocuteur')}
            />
          ))
        )}

        {/* Driver live position map */}
        {driverPosition && (
          <div style={{ height: 200, marginTop: 12, borderRadius: 12, overflow: 'hidden' }}>
            <MapContainer
              center={driverPosition}
              zoom={15}
              style={{ height: '100%', width: '100%' }}
              zoomControl={false}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapViewUpdater position={driverPosition} />
              <Marker position={driverPosition}>
                <Popup>Position du conducteur</Popup>
              </Marker>
            </MapContainer>
          </div>
        )}
      </div>

      {/* Input Area — disabled once ride is completed */}
      <ChatInput onSend={onSendMessage} isLoading={isLoading} disabled={rideCompleted} />
    </div>
  );
}
