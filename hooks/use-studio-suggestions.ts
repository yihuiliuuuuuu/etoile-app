import { useEffect, useRef, useState } from 'react';

import {
  isPlacesConfigured,
  searchStudios,
  type StudioSuggestion,
} from '@/services/places-api';

const DEBOUNCE_MS = 300;

/**
 * Resolves the user's city without forcing a prompt loop: it requests
 * foreground permission once, reverse-geocodes the coarse position to a city
 * name, and returns it if available. Returns `undefined` when permission is
 * denied or lookup fails so searches still run without a city scope.
 */
async function resolveCity(): Promise<string | undefined> {
  try {
    const Location = await import('expo-location');
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status === 'undetermined') {
      ({ status } = await Location.requestForegroundPermissionsAsync());
    }
    if (status !== 'granted') return undefined;

    const last = await Location.getLastKnownPositionAsync();
    const pos = last ?? (await Location.getCurrentPositionAsync({}));
    const results = await Location.reverseGeocodeAsync({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    });
    const place = results[0];
    return place?.city ?? place?.subregion ?? place?.region ?? undefined;
  } catch {
    return undefined;
  }
}

export function useStudioSuggestions(query: string, enabled: boolean) {
  const [suggestions, setSuggestions] = useState<StudioSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const cityRef = useRef<string | undefined>(undefined);
  const cityResolvedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !isPlacesConfigured()) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      if (!cityResolvedRef.current) {
        cityRef.current = await resolveCity();
        cityResolvedRef.current = true;
      }
      if (cancelled) return;

      const results = await searchStudios(trimmed, {
        city: cityRef.current,
        signal: controller.signal,
      });
      if (cancelled) return;

      setSuggestions(results);
      setLoading(false);
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, enabled]);

  return { suggestions, loading };
}
