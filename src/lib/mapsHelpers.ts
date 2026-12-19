export interface LiveHospitalResult {
  id: string;
  name: string;
  address: string;
  cityLabel: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  phone?: string;
  website?: string;
  googleMapsUri?: string;
  businessStatus?: string;
  isOpenNow?: boolean;
  weekdayHours?: string[];
}

export type HospitalSortOption = 'relevance' | 'rating' | 'reviews';

export interface LiveHospitalFilterOptions {
  openNowOnly: boolean;
  minRating: number;
  sortBy: HospitalSortOption;
}

export const POPULAR_CITIES = [
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Kochi',
  'Lucknow',
  'London',
  'New York',
  'Singapore',
  'Dubai',
  'Tokyo',
] as const;

/**
 * Formats a user-entered city query into a focused hospital search string for Places API (New).
 */
export function buildHospitalSearchQuery(city: string): string {
  const cleaned = city.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (/\b(hospitals?|clinics?|medical centers?|medical centres?)\b/i.test(cleaned)) {
    return cleaned;
  }
  return `hospitals in ${cleaned}`;
}

/**
 * Filters and sorts live hospital search results returned by Places API (New).
 */
export function filterAndSortLiveHospitals(
  items: LiveHospitalResult[],
  options: LiveHospitalFilterOptions
): LiveHospitalResult[] {
  const filtered = items.filter((item) => {
    if (options.openNowOnly && item.isOpenNow !== true) return false;
    if (options.minRating > 0 && (item.rating ?? 0) < options.minRating) return false;
    return true;
  });

  if (options.sortBy === 'rating') {
    return [...filtered].sort((a, b) => {
      const diff = (b.rating ?? 0) - (a.rating ?? 0);
      if (diff !== 0) return diff;
      return (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
    });
  }

  if (options.sortBy === 'reviews') {
    return [...filtered].sort(
      (a, b) => (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0)
    );
  }

  return filtered;
}

/**
 * Returns a Google Maps link for viewing/directions without hardcoding unverified place data.
 */
export function buildGoogleMapsDirectionsUrl(hospital: Pick<LiveHospitalResult, 'id' | 'name' | 'location' | 'googleMapsUri'>): string {
  if (hospital.googleMapsUri && /^https:\/\//.test(hospital.googleMapsUri)) {
    return hospital.googleMapsUri;
  }
  const params = new URLSearchParams({
    api: '1',
    query: hospital.name || `${hospital.location.lat},${hospital.location.lng}`,
  });
  if (hospital.id) {
    params.set('query_place_id', hospital.id);
  }
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

/**
 * Detects Google Maps Platform quota/rate-limit errors so the top-level banner can notify the user.
 */
export function isMapsQuotaError(error: unknown): boolean {
  if (!error) return false;
  const msg = error instanceof Error ? error.message : String(error);
  const status = typeof error === 'object' && error !== null && 'status' in error ? String((error as { status: unknown }).status) : '';
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  const combined = `${msg} ${status} ${code}`;
  return (
    combined.includes('RESOURCE_EXHAUSTED') ||
    combined.includes('OVER_QUERY_LIMIT') ||
    combined.includes('OverQuotaMapError') ||
    combined.includes('QuotaExceededError') ||
    /\b429\b/.test(combined)
  );
}
