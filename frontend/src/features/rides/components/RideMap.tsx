import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import { useRideRoute, type LatLngTuple } from "../hooks/useRideRoute";

const createPinIcon = (glyph: string, color: string) =>
  L.divIcon({
    className: "ride-map-pin",
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.25);color:#ffffff;font-size:12px;font-weight:700;">
        ${glyph}
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -18],
  });

const departureIcon = createPinIcon("D", "#16a34a");
const destinationIcon = createPinIcon("A", "#dc2626");

interface RideMapProps {
  departureCoords?: number[];
  destinationCoords?: number[];
  departureName?: string;
  destinationName?: string;
}

const toLatLng = (coords?: number[]): LatLngTuple | null => {
  if (!coords || coords.length < 2) return null;
  return [coords[1], coords[0]];
};

function FitBounds({
  routePath,
  departureCoords,
  destinationCoords,
}: {
  routePath: LatLngTuple[];
} & Pick<RideMapProps, "departureCoords" | "destinationCoords">) {
  const map = useMap();
  const lastViewportKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const departureLatLng = toLatLng(departureCoords);
    const destinationLatLng = toLatLng(destinationCoords);

    const viewportKey = routePath.length
      ? routePath.map((point) => point.join(",")).join(";")
      : [
          departureLatLng?.join(",") ?? "none",
          destinationLatLng?.join(",") ?? "none",
        ].join("|");

    if (lastViewportKeyRef.current === viewportKey) {
      return;
    }

    if (routePath.length > 1) {
      const bounds = L.latLngBounds(routePath);
      map.fitBounds(bounds, {
        padding: [48, 48],
        maxZoom: 12,
        animate: false,
      });
    } else if (departureLatLng && destinationLatLng) {
      const bounds = L.latLngBounds(departureLatLng, destinationLatLng);
      map.fitBounds(bounds, {
        padding: [48, 48],
        maxZoom: 12,
        animate: false,
      });
    } else if (departureLatLng) {
      map.setView(departureLatLng, 12, { animate: false });
    } else if (destinationLatLng) {
      map.setView(destinationLatLng, 12, { animate: false });
    }

    lastViewportKeyRef.current = viewportKey;
  }, [map, departureCoords, destinationCoords, routePath]);

  return null;
}

const RideMap = ({
  departureCoords,
  destinationCoords,
  departureName,
  destinationName,
}: RideMapProps) => {
  const { routePath, routeMeta, isRouteLoading } = useRideRoute(
    departureCoords,
    destinationCoords,
  );

  const departureLatLng = toLatLng(departureCoords);
  const destinationLatLng = toLatLng(destinationCoords);

  const hasDeparture = Boolean(departureLatLng);
  const hasDestination = Boolean(destinationLatLng);
  const hasMarkers = hasDeparture || hasDestination;
  const hasRoute = hasDeparture && hasDestination;

  const statusMessage = useMemo(() => {
    if (!hasDeparture && !hasDestination) {
      return "Ajoutez un départ et une destination pour visualiser l'itinéraire.";
    }

    if (hasDeparture && !hasDestination) {
      return "Départ ajouté. Sélectionnez maintenant une destination.";
    }

    if (!hasDeparture && hasDestination) {
      return "Destination ajoutée. Sélectionnez maintenant un départ.";
    }

    if (isRouteLoading) {
      return "Calcul du meilleur trajet en cours...";
    }

    if (routeMeta?.isFallback) {
      return "Tracé simplifié : impossible de récupérer un trajet routier pour le moment.";
    }

    return "Itinéraire prêt : vérifiez le trajet avant publication.";
  }, [hasDeparture, hasDestination, isRouteLoading, routeMeta]);

  const routeSummary = useMemo(() => {
    if (!routeMeta || routeMeta.isFallback) return null;

    const distanceLabel = `${routeMeta.distanceKm.toFixed(1)} km`;
    const durationLabel = `${Math.round(routeMeta.durationMin)} min`;
    return `${distanceLabel} - ${durationLabel}`;
  }, [routeMeta]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-gray-200 shadow-sm">
      <MapContainer
        center={[46.2276, 2.2137]}
        zoom={6}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {hasMarkers && (
          <FitBounds
            routePath={routePath}
            departureCoords={departureCoords}
            destinationCoords={destinationCoords}
          />
        )}

        {hasRoute && routePath.length > 1 && (
          <>
            <Polyline
              positions={routePath}
              pathOptions={{
                color: "#ffffff",
                weight: 10,
                opacity: 0.95,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
            <Polyline
              positions={routePath}
              pathOptions={{
                color: routeMeta?.isFallback ? "#6b7280" : "#2563eb",
                weight: 6,
                opacity: 0.95,
                lineCap: "round",
                lineJoin: "round",
                dashArray: routeMeta?.isFallback ? "8 8" : undefined,
              }}
            />
          </>
        )}

        {departureLatLng && (
          <Marker position={departureLatLng} icon={departureIcon}>
            <Popup>{departureName || "Départ"}</Popup>
          </Marker>
        )}

        {destinationLatLng && (
          <Marker position={destinationLatLng} icon={destinationIcon}>
            <Popup>{destinationName || "Destination"}</Popup>
          </Marker>
        )}
      </MapContainer>

      <div className="absolute left-3 right-3 top-3 z-[1000] pointer-events-none">
        <p className="bg-white/90 backdrop-blur-sm border border-gray-200 px-3 py-2 rounded-lg text-sm text-gray-700 shadow-sm">
          {statusMessage}
        </p>
      </div>

      {routeSummary && (
        <div className="absolute bottom-3 left-3 z-[1000] pointer-events-none">
          <p className="bg-white/90 backdrop-blur-sm border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-700 shadow-sm">
            {routeSummary}
          </p>
        </div>
      )}

      {(hasDeparture || hasDestination) && (
        <div className="absolute bottom-3 right-3 z-[1000] pointer-events-none">
          <div className="bg-white/90 backdrop-blur-sm border border-gray-200 px-3 py-2 rounded-lg text-xs text-gray-700 shadow-sm space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-600" />
              <span>Départ</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600" />
              <span>Arrivée</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RideMap;
