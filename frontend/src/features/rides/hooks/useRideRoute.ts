import { useEffect, useMemo, useRef, useState } from "react";
import config from "../../../shared/config";

export type LatLngTuple = [number, number];

export interface RouteMeta {
  distanceKm: number;
  durationMin: number;
  isFallback: boolean;
  source: "ors" | "osrm" | "fallback";
}

interface CachedRoute {
  path: LatLngTuple[];
  meta: RouteMeta;
}

const toLatLng = (coords?: number[]): LatLngTuple | null => {
  if (!coords || coords.length < 2) {
    return null;
  }

  return [coords[1], coords[0]];
};

const parseOsrmRoute = (
  payload: unknown,
): { path: LatLngTuple[]; distanceKm: number; durationMin: number } => {
  const primaryRoute = (
    payload as {
      routes?: Array<{
        geometry?: { coordinates?: number[][] };
        distance?: number;
        duration?: number;
      }>;
    }
  )?.routes?.[0];
  const coordinates = primaryRoute?.geometry?.coordinates;

  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error("OSRM route geometry missing");
  }

  const path = coordinates
    .map((point) => [point[1], point[0]] as LatLngTuple)
    .filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]));

  if (path.length < 2) {
    throw new Error("OSRM route contains too few points");
  }

  return {
    path,
    distanceKm: (primaryRoute?.distance ?? 0) / 1000,
    durationMin: (primaryRoute?.duration ?? 0) / 60,
  };
};

const parseOrsRoute = (
  payload: unknown,
): { path: LatLngTuple[]; distanceKm: number; durationMin: number } => {
  const firstFeature = (
    payload as {
      features?: Array<{
        geometry?: { coordinates?: number[][] };
        properties?: { summary?: { distance?: number; duration?: number } };
      }>;
    }
  )?.features?.[0];
  const coordinates = firstFeature?.geometry?.coordinates;

  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error("ORS route geometry missing");
  }

  const path = coordinates
    .map((point) => [point[1], point[0]] as LatLngTuple)
    .filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]));

  if (path.length < 2) {
    throw new Error("ORS route contains too few points");
  }

  const summary = firstFeature?.properties?.summary;

  return {
    path,
    distanceKm: (summary?.distance ?? 0) / 1000,
    durationMin: (summary?.duration ?? 0) / 60,
  };
};

export const useRideRoute = (
  departureCoords?: number[],
  destinationCoords?: number[],
) => {
  const [routePath, setRoutePath] = useState<LatLngTuple[]>([]);
  const [routeMeta, setRouteMeta] = useState<RouteMeta | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  const routeCacheRef = useRef<Map<string, CachedRoute>>(new Map());
  const activeRequestIdRef = useRef(0);

  const departureKey =
    departureCoords && departureCoords.length >= 2
      ? `${departureCoords[0]},${departureCoords[1]}`
      : null;

  const destinationKey =
    destinationCoords && destinationCoords.length >= 2
      ? `${destinationCoords[0]},${destinationCoords[1]}`
      : null;

  const routeKey = useMemo(() => {
    if (!departureKey || !destinationKey) {
      return null;
    }

    return `${departureKey}|${destinationKey}`;
  }, [departureKey, destinationKey]);

  useEffect(() => {
    if (!routeKey || !departureCoords || !destinationCoords) {
      setRoutePath([]);
      setRouteMeta(null);
      setIsRouteLoading(false);
      return;
    }

    const cachedRoute = routeCacheRef.current.get(routeKey);
    if (cachedRoute) {
      setRoutePath(cachedRoute.path);
      setRouteMeta(cachedRoute.meta);
      setIsRouteLoading(false);
      return;
    }

    const departureLatLng = toLatLng(departureCoords);
    const destinationLatLng = toLatLng(destinationCoords);

    if (!departureLatLng || !destinationLatLng) {
      setRoutePath([]);
      setRouteMeta(null);
      setIsRouteLoading(false);
      return;
    }

    const fallbackPath: LatLngTuple[] = [departureLatLng, destinationLatLng];
    const requestId = ++activeRequestIdRef.current;
    const controller = new AbortController();

    const fetchRoute = async () => {
      setIsRouteLoading(true);

      try {
        const providers: Array<"ors" | "osrm"> =
          config.routingProvider === "ors"
            ? ["ors"]
            : config.routingProvider === "osrm"
              ? ["osrm"]
              : ["ors", "osrm"];

        let resolvedPath: LatLngTuple[] | null = null;
        let resolvedMeta: RouteMeta | null = null;

        for (const provider of providers) {
          try {
            if (provider === "ors") {
              if (!config.orsApiKey.trim()) {
                continue;
              }

              const orsResponse = await fetch(config.orsDirectionsUrl, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: config.orsApiKey,
                },
                body: JSON.stringify({
                  coordinates: [
                    [departureCoords[0], departureCoords[1]],
                    [destinationCoords[0], destinationCoords[1]],
                  ],
                  instructions: false,
                }),
                signal: controller.signal,
              });

              if (!orsResponse.ok) {
                throw new Error("ORS request failed");
              }

              const orsPayload = await orsResponse.json();
              const orsRoute = parseOrsRoute(orsPayload);

              resolvedPath = orsRoute.path;
              resolvedMeta = {
                distanceKm: orsRoute.distanceKm,
                durationMin: orsRoute.durationMin,
                isFallback: false,
                source: "ors",
              };
              break;
            }

            const osrmUrl =
              `${config.osrmBaseUrl}/${departureCoords[0]},${departureCoords[1]};` +
              `${destinationCoords[0]},${destinationCoords[1]}?overview=full&geometries=geojson`;

            const osrmResponse = await fetch(osrmUrl, {
              signal: controller.signal,
            });
            if (!osrmResponse.ok) {
              throw new Error("OSRM request failed");
            }

            const osrmPayload = await osrmResponse.json();
            const osrmRoute = parseOsrmRoute(osrmPayload);

            resolvedPath = osrmRoute.path;
            resolvedMeta = {
              distanceKm: osrmRoute.distanceKm,
              durationMin: osrmRoute.durationMin,
              isFallback: false,
              source: "osrm",
            };
            break;
          } catch (providerError) {
            if (
              providerError instanceof DOMException &&
              providerError.name === "AbortError"
            ) {
              throw providerError;
            }
          }
        }

        if (!resolvedPath || !resolvedMeta) {
          throw new Error("No routing provider returned a route");
        }

        routeCacheRef.current.set(routeKey, {
          path: resolvedPath,
          meta: resolvedMeta,
        });

        if (activeRequestIdRef.current === requestId) {
          setRoutePath(resolvedPath);
          setRouteMeta(resolvedMeta);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (activeRequestIdRef.current === requestId) {
          setRoutePath(fallbackPath);
          setRouteMeta({
            distanceKm: 0,
            durationMin: 0,
            isFallback: true,
            source: "fallback",
          });
        }
      } finally {
        if (activeRequestIdRef.current === requestId) {
          setIsRouteLoading(false);
        }
      }
    };

    fetchRoute();

    return () => {
      controller.abort();
    };
  }, [routeKey, departureCoords, destinationCoords]);

  return {
    routePath,
    routeMeta,
    isRouteLoading,
  };
};
