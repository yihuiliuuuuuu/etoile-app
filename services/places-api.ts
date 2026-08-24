const PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY ?? '';
const SEARCH_TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';

export type StudioSuggestion = {
  /** Place display name, used as the school name. */
  name: string;
  /** Address / locality shown as secondary text. */
  subtitle: string;
};

function looksLikePlaceholder(value: string): boolean {
  const v = value.trim();
  return !v || v.includes('...') || v.includes('YOUR_') || v.toLowerCase().includes('here');
}

export function isPlacesConfigured(): boolean {
  return !looksLikePlaceholder(PLACES_API_KEY);
}

type SearchTextResponse = {
  places?: {
    displayName?: { text?: string };
    formattedAddress?: string;
  }[];
};

/**
 * Searches dance studios matching `query` via the Google Places (New) Text Search
 * API. When `city` is provided, it is folded into the text query so results
 * surface studios across that whole city rather than only those within a small
 * radius of the user. Returns an empty list when not configured or on any
 * failure so callers can fall back to manual entry.
 */
export async function searchStudios(
  query: string,
  options: { city?: string; signal?: AbortSignal } = {},
): Promise<StudioSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2 || !isPlacesConfigured()) return [];

  const city = options.city?.trim();
  const textQuery = city
    ? `${trimmed} dance studio in ${city}`
    : `${trimmed} dance studio`;

  const body: Record<string, unknown> = {
    textQuery,
    maxResultCount: 6,
  };

  try {
    const res = await fetch(SEARCH_TEXT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': PLACES_API_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress',
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });

    if (!res.ok) return [];

    const json = (await res.json()) as SearchTextResponse;
    const seen = new Set<string>();
    const out: StudioSuggestion[] = [];

    for (const place of json.places ?? []) {
      const name = place.displayName?.text?.trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      out.push({ name, subtitle: place.formattedAddress?.trim() ?? '' });
    }

    return out;
  } catch {
    return [];
  }
}
