import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";

const DefaultIcon = L.icon({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface RideMapProps {
  departureCoords?: number[];
  destinationCoords?: number[];
  departureName?: string;
  destinationName?: string;
}

function FitBounds({
  departureCoords,
  destinationCoords,
}: Pick<RideMapProps, "departureCoords" | "destinationCoords">) {
  const map = useMap();

  useEffect(() => {
    if (departureCoords && destinationCoords) {
      const bounds = L.latLngBounds(
        [departureCoords[1], departureCoords[0]],
        [destinationCoords[1], destinationCoords[0]],
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (departureCoords) {
      map.setView([departureCoords[1], departureCoords[0]], 13);
    } else if (destinationCoords) {
      map.setView([destinationCoords[1], destinationCoords[0]], 13);
    }
  }, [map, departureCoords, destinationCoords]);

  return null;
}

const RideMap = ({
  departureCoords,
  destinationCoords,
  departureName,
  destinationName,
}: RideMapProps) => {
  const hasMarkers = departureCoords || destinationCoords;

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
            departureCoords={departureCoords}
            destinationCoords={destinationCoords}
          />
        )}

        {departureCoords && (
          <Marker position={[departureCoords[1], departureCoords[0]]}>
            <Popup>{departureName || "Departure"}</Popup>
          </Marker>
        )}

        {destinationCoords && (
          <Marker position={[destinationCoords[1], destinationCoords[0]]}>
            <Popup>{destinationName || "Destination"}</Popup>
          </Marker>
        )}
      </MapContainer>

      {!hasMarkers && (
        <div className="absolute inset-0 flex items-center justify-center z-[1000] pointer-events-none">
          <p className="bg-white/80 px-4 py-2 rounded-lg text-sm text-gray-500">
            Saisissez un départ et une destination
          </p>
        </div>
      )}
    </div>
  );
};

export default RideMap;
