import React, { useMemo } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { colors } from "../../../shared/theme";

interface LocationMapModalProps {
  visible: boolean;
  title: string;
  departureCoordinates: { latitude: number; longitude: number } | null;
  destinationCoordinates: { latitude: number; longitude: number } | null;
  onClose: () => void;
}

export const LocationMapModal: React.FC<LocationMapModalProps> = ({
  visible,
  title,
  departureCoordinates,
  destinationCoordinates,
  onClose,
}) => {
  if (!departureCoordinates && !destinationCoordinates) {
    return null;
  }

  const mapHtml = useMemo(() => {
    const departure = departureCoordinates
      ? {
          latitude: departureCoordinates.latitude,
          longitude: departureCoordinates.longitude,
        }
      : null;
    const destination = destinationCoordinates
      ? {
          latitude: destinationCoordinates.latitude,
          longitude: destinationCoordinates.longitude,
        }
      : null;

    const center = departure ?? destination ?? { latitude: 0, longitude: 0 };
    const departureJs = departure
      ? `[${departure.latitude}, ${departure.longitude}]`
      : "null";
    const destinationJs = destination
      ? `[${destination.latitude}, ${destination.longitude}]`
      : "null";

    return `<!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <link
            rel="stylesheet"
            href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          />
          <style>
            html, body, #map { height: 100%; margin: 0; padding: 0; }
            .leaflet-container { background: #f3f4f6; }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <script>
            const createPinIcon = (glyph, color) => L.divIcon({
              className: 'ride-map-pin',
              html: '<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:' + color + ';border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.25);color:#ffffff;font-size:12px;font-weight:700;">' + glyph + '</div>',
              iconSize: [30, 30],
              iconAnchor: [15, 15],
              popupAnchor: [0, -18]
            });

            const departureIcon = createPinIcon('D', '#16a34a');
            const destinationIcon = createPinIcon('A', '#dc2626');
            const departure = ${departureJs};
            const destination = ${destinationJs};
            const map = L.map('map', { zoomControl: true }).setView([${center.latitude}, ${center.longitude}], ${
              departure && destination ? 12 : 14
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);

            const markers = [];

            if (departure) {
              markers.push(L.marker(departure, { icon: departureIcon }).addTo(map));
            }

            if (destination) {
              markers.push(L.marker(destination, { icon: destinationIcon }).addTo(map));
            }

            if (departure && destination) {
              const fallback = L.polyline([departure, destination], {
                color: '#94a3b8',
                weight: 4,
                opacity: 0.7,
                dashArray: '8 8'
              }).addTo(map);

              fetch(
                'https://router.project-osrm.org/route/v1/driving/' +
                departure[1] + ',' + departure[0] + ';' +
                destination[1] + ',' + destination[0] +
                '?overview=full&geometries=geojson'
              )
                .then((response) => response.json())
                .then((data) => {
                  const route = data && data.routes && data.routes[0];
                  const coordinates = route && route.geometry && route.geometry.coordinates;

                  if (!Array.isArray(coordinates) || coordinates.length < 2) {
                    return;
                  }

                  map.removeLayer(fallback);

                  const routePath = coordinates.map((point) => [point[1], point[0]]);
                  L.polyline(routePath, {
                    color: '#2563eb',
                    weight: 5,
                    opacity: 0.95,
                    lineCap: 'round',
                    lineJoin: 'round'
                  }).addTo(map);

                  map.fitBounds(L.latLngBounds(routePath), {
                    padding: [48, 48],
                    maxZoom: 14,
                    animate: false
                  });
                })
                .catch(() => {
                  map.fitBounds(L.latLngBounds([departure, destination]), {
                    padding: [48, 48],
                    maxZoom: 14,
                    animate: false
                  });
                });
            } else if (departure) {
              map.setView(departure, 14, { animate: false });
            } else if (destination) {
              map.setView(destination, 14, { animate: false });
            }

            if (markers.length === 1) {
              map.setView(markers[0].getLatLng(), 14, { animate: false });
            }
          </script>
        </body>
      </html>`;
  }, [departureCoordinates, destinationCoordinates]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Fermer</Text>
            </Pressable>
          </View>

          <WebView
            originWhitelist={["*"]}
            source={{ html: mapHtml }}
            style={styles.map}
            startInLoadingState
            javaScriptEnabled
            domStorageEnabled
            mixedContentMode="always"
            renderLoading={() => (
              <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>
                  Chargement de la carte...
                </Text>
              </View>
            )}
          />

          <Text style={styles.helperText}>
            Ajustez le zoom pour confirmer l'emplacement.
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
    minHeight: 520,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[800],
  },
  closeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.gray[100],
  },
  closeButtonText: {
    color: colors.gray[700],
    fontWeight: "600",
  },
  map: {
    width: "100%",
    height: 420,
    borderRadius: 16,
    overflow: "hidden",
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gray[50],
  },
  loadingText: {
    color: colors.gray[500],
    fontSize: 13,
  },
  helperText: {
    marginTop: 12,
    color: colors.gray[500],
    fontSize: 13,
  },
});
