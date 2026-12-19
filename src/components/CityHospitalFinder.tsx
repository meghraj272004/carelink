/// <reference types="google.maps" />
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Search,
  MapPin,
  Star,
  Phone,
  Globe,
  Navigation,
  Crosshair,
  Loader2,
  AlertCircle,
  Building2,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  POPULAR_CITIES,
  buildGoogleMapsDirectionsUrl,
  buildHospitalSearchQuery,
  filterAndSortLiveHospitals,
  isMapsQuotaError,
  type HospitalSortOption,
  type LiveHospitalResult,
} from '../lib/mapsHelpers';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 }; // Bengaluru starting viewport
const INITIAL_CITY = 'Bengaluru';

interface CityHospitalFinderLabels {
  searchPlaceholder: string;
  searchButton: string;
  nearMe: string;
  popularCities: string;
  filters: string;
  openNow: string;
  anyRating: string;
  sortRelevance: string;
  sortRating: string;
  sortReviews: string;
  directions: string;
  website: string;
  operational: string;
  reviews: string;
  noResults: string;
  noResultsHint: string;
  emergencyNote: string;
  poweredBy: string;
}

const DEFAULT_FINDER_LABELS: CityHospitalFinderLabels = {
  searchPlaceholder: 'Type any city (e.g., Pune, Kochi, Jaipur, London, Tokyo)...',
  searchButton: 'Find Hospitals',
  nearMe: 'Near Me',
  popularCities: 'Popular cities:',
  filters: 'Filters:',
  openNow: 'Open now',
  anyRating: 'Any rating',
  sortRelevance: 'Sort: Relevance',
  sortRating: 'Sort: Highest rated',
  sortReviews: 'Sort: Most reviewed',
  directions: 'Directions',
  website: 'Website',
  operational: 'Operational',
  reviews: 'reviews',
  noResults: 'No hospitals matched your filters',
  noResultsHint: 'Try widening your rating filter or searching another city name.',
  emergencyNote: 'For medical emergencies, dial local emergency services (108 / 112 / 911) immediately.',
  poweredBy: 'Live hospital data powered by Google Maps Platform',
};

interface CityHospitalFinderProps {
  defaultCity?: string;
  compact?: boolean;
  language?: string;
  labels?: Partial<CityHospitalFinderLabels>;
}

interface HospitalMarkerProps {
  hospital: LiveHospitalResult;
  isSelected: boolean;
  labels: CityHospitalFinderLabels;
  onSelect: (id: string) => void;
  onCloseInfo: () => void;
}

function HospitalMarker({ hospital, isSelected, labels, onSelect, onCloseInfo }: HospitalMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const directionsUrl = buildGoogleMapsDirectionsUrl(hospital);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={hospital.location}
        title={hospital.name}
        zIndex={isSelected ? 100 : 1}
        onClick={() => onSelect(hospital.id)}
      >
        <Pin
          background={isSelected ? '#0D9488' : '#102B42'}
          borderColor={isSelected ? '#0F766E' : '#0B1D2A'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={280}
          shouldFocus={false}
          onCloseClick={onCloseInfo}
        >
          <div className="p-1 text-[#172B3A] space-y-1.5">
            <h4 className="text-sm font-bold leading-snug text-[#102B42]">
              {hospital.name}
            </h4>
            {typeof hospital.rating === 'number' && (
              <div className="flex items-center gap-1.5 text-xs tabular-nums">
                <span className="font-semibold text-amber-600">
                  ★ {hospital.rating.toFixed(1)}
                </span>
                {typeof hospital.userRatingCount === 'number' && (
                  <span className="text-[#5B6B7F]">
                    ({hospital.userRatingCount.toLocaleString()} {labels.reviews})
                  </span>
                )}
                {hospital.isOpenNow === true && (
                  <span className="font-medium text-[#0D9488]">· {labels.openNow}</span>
                )}
                {hospital.isOpenNow === false && (
                  <span className="font-medium text-rose-600">· Closed</span>
                )}
              </div>
            )}
            <p className="text-xs text-[#5B6B7F] leading-snug">{hospital.address}</p>
            {hospital.phone && (
              <p className="text-xs text-[#102B42] font-medium tabular-nums">
                {hospital.phone}
              </p>
            )}
            <div className="pt-1.5 flex items-center gap-3 text-xs font-semibold">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0D9488] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded"
              >
                {labels.directions}
              </a>
              {hospital.website && (
                <a
                  href={hospital.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#102B42] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#102B42] rounded"
                >
                  {labels.website}
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface SearchControllerProps {
  queryKey: string;
  cityInput: string;
  language: string;
  nearbyCoords: { lat: number; lng: number } | null;
  openNowOnly: boolean;
  panTarget: { id: string; lat: number; lng: number; seq: number } | null;
  onResults: (results: LiveHospitalResult[], label: string) => void;
  onLoading: (loading: boolean) => void;
  onError: (message: string | null) => void;
  onSuggestions: (suggestions: Array<{ label: string; placeId: string }>) => void;
  suggestionQuery: string;
}

function normalizePlaceResult(
  place: google.maps.places.Place,
  cityLabel: string,
  assumedOpenNow: boolean
): LiveHospitalResult | null {
  if (!place.location || !place.id) return null;
  const lat = place.location.lat();
  const lng = place.location.lng();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  return {
    id: place.id,
    name: place.displayName || 'Hospital',
    address: place.formattedAddress || cityLabel,
    cityLabel,
    location: { lat, lng },
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount:
      typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    phone: place.nationalPhoneNumber || place.internationalPhoneNumber || undefined,
    website: place.websiteURI || undefined,
    googleMapsUri: place.googleMapsURI || undefined,
    businessStatus: place.businessStatus || undefined,
    isOpenNow: assumedOpenNow ? true : undefined,
    weekdayHours: place.regularOpeningHours?.weekdayDescriptions || undefined,
  };
}

function PlacesSearchController({
  queryKey,
  cityInput,
  language,
  nearbyCoords,
  openNowOnly,
  panTarget,
  onResults,
  onLoading,
  onError,
  onSuggestions,
  suggestionQuery,
}: SearchControllerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const coreLib = useMapsLibrary('core');

  const lastFetchedKeyRef = useRef<string>('');
  const inFlightKeyRef = useRef<string>('');
  const lastSuggestionKeyRef = useRef<string>('');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  const callbacksRef = useRef({ onResults, onLoading, onError, onSuggestions });
  callbacksRef.current = { onResults, onLoading, onError, onSuggestions };

  const nearbyLat = nearbyCoords?.lat ?? null;
  const nearbyLng = nearbyCoords?.lng ?? null;

  // Execute live hospital search via Places API (New) — no legacy PlacesService
  useEffect(() => {
    if (!placesLib || !queryKey) return;
    if (lastFetchedKeyRef.current === queryKey || inFlightKeyRef.current === queryKey) return;

    let cancelled = false;
    inFlightKeyRef.current = queryKey;
    callbacksRef.current.onLoading(true);
    callbacksRef.current.onError(null);

    const run = async () => {
      try {
        const fields = [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'userRatingCount',
          'nationalPhoneNumber',
          'internationalPhoneNumber',
          'websiteURI',
          'googleMapsURI',
          'regularOpeningHours',
          'businessStatus',
        ];

        let places: google.maps.places.Place[] = [];
        let label = cityInput.trim();

        if (queryKey.startsWith('nearby:') && nearbyLat !== null && nearbyLng !== null) {
          label = 'Near your location';
          const res = await placesLib.Place.searchNearby({
            fields,
            locationRestriction: {
              center: { lat: nearbyLat, lng: nearbyLng },
              radius: 12000,
            },
            includedPrimaryTypes: ['hospital'],
            maxResultCount: 18,
          });
          places = res.places ?? [];
        } else {
          const textQuery = buildHospitalSearchQuery(cityInput);
          const res = await placesLib.Place.searchByText({
            textQuery,
            fields,
            includedType: 'hospital',
            isOpenNow: openNowOnly ? true : undefined,
            maxResultCount: 18,
            language: language || 'en',
          });
          places = res.places ?? [];
        }

        if (cancelled) return;

        lastFetchedKeyRef.current = queryKey;
        inFlightKeyRef.current = '';

        const normalized = places
          .map((p) => normalizePlaceResult(p, label, openNowOnly && !queryKey.startsWith('nearby:')))
          .filter((item): item is LiveHospitalResult => item !== null);

        callbacksRef.current.onResults(normalized, label);
        callbacksRef.current.onLoading(false);

        if (map && coreLib && normalized.length > 0) {
          const bounds = new coreLib.LatLngBounds();
          normalized.forEach((h) => bounds.extend(h.location));
          map.fitBounds(bounds, 48);
          if (normalized.length === 1) {
            map.setZoom(14);
          }
        }
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = queryKey;
        inFlightKeyRef.current = '';
        callbacksRef.current.onLoading(false);

        if (isMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          callbacksRef.current.onError(
            'Hospital search quota reached for now. Please try again later.'
          );
          return;
        }
        callbacksRef.current.onError(
          'Unable to load hospitals for that city right now. Please check your connection and try another city.'
        );
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [placesLib, coreLib, map, queryKey, cityInput, language, nearbyLat, nearbyLng, openNowOnly]);

  // Debounced city autocomplete using modern AutocompleteSuggestion API
  useEffect(() => {
    const trimmed = suggestionQuery.trim();
    if (!placesLib || trimmed.length < 2) {
      callbacksRef.current.onSuggestions([]);
      return;
    }
    if (lastSuggestionKeyRef.current === trimmed) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            includedPrimaryTypes: [
              'locality',
              'administrative_area_level_1',
              'administrative_area_level_2',
            ],
            sessionToken: sessionTokenRef.current,
          });
        if (cancelled) return;
        lastSuggestionKeyRef.current = trimmed;
        const parsed: Array<{ label: string; placeId: string }> = [];
        for (const s of suggestions ?? []) {
          const pred = s.placePrediction;
          if (!pred) continue;
          const label = pred.text?.toString() || '';
          const placeId = pred.placeId || '';
          if (label && placeId) {
            parsed.push({ label, placeId });
          }
          if (parsed.length >= 5) break;
        }
        callbacksRef.current.onSuggestions(parsed);
      } catch (err) {
        if (cancelled) return;
        lastSuggestionKeyRef.current = trimmed;
        if (isMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        callbacksRef.current.onSuggestions([]);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, suggestionQuery]);

  // Pan map smoothly only when the user explicitly selects a hospital
  const panSeq = panTarget?.seq ?? 0;
  const panLat = panTarget?.lat ?? null;
  const panLng = panTarget?.lng ?? null;
  useEffect(() => {
    if (!map || !panSeq || panLat === null || panLng === null) return;
    map.panTo({ lat: panLat, lng: panLng });
    if ((map.getZoom() ?? 10) < 13) {
      map.setZoom(14);
    }
  }, [map, panSeq, panLat, panLng]);

  return null;
}

function MapsLoadStatusNotice() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>
          Google Maps could not load right now. Please check your network connection or API key restrictions.
        </span>
      </div>
    );
  }
  return null;
}

export function CityHospitalFinder({
  defaultCity = INITIAL_CITY,
  compact = false,
  language = 'en',
  labels: customLabels,
}: CityHospitalFinderProps) {
  const labels = useMemo<CityHospitalFinderLabels>(
    () => ({ ...DEFAULT_FINDER_LABELS, ...customLabels }),
    [customLabels]
  );
  const [cityInput, setCityInput] = useState(defaultCity);
  const [submittedCity, setSubmittedCity] = useState(defaultCity);
  const [searchVersion, setSearchVersion] = useState(1);
  const [nearbyCoords, setNearbyCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [suggestionQuery, setSuggestionQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ label: string; placeId: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [results, setResults] = useState<LiveHospitalResult[]>([]);
  const [activeLabel, setActiveLabel] = useState(defaultCity);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panTarget, setPanTarget] = useState<{ id: string; lat: number; lng: number; seq: number } | null>(null);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<HospitalSortOption>('relevance');

  const queryKey = nearbyCoords
    ? `nearby:${nearbyCoords.lat.toFixed(4)},${nearbyCoords.lng.toFixed(4)}:${language}:${searchVersion}`
    : `city:${submittedCity.trim().toLowerCase()}:open=${openNowOnly ? 1 : 0}:lang=${language}:${searchVersion}`;

  const visibleHospitals = useMemo(
    () =>
      filterAndSortLiveHospitals(results, {
        openNowOnly: nearbyCoords ? openNowOnly : false,
        minRating,
        sortBy,
      }),
    [results, nearbyCoords, openNowOnly, minRating, sortBy]
  );

  const handleSelectHospital = (hospital: LiveHospitalResult) => {
    setSelectedId(hospital.id);
    setPanTarget((prev) => ({
      id: hospital.id,
      lat: hospital.location.lat,
      lng: hospital.location.lng,
      seq: (prev?.seq ?? 0) + 1,
    }));
  };

  const handleResults = useCallback((items: LiveHospitalResult[], label: string) => {
    setResults(items);
    setActiveLabel(label);
    setSelectedId(null);
  }, []);

  const triggerCitySearch = (city: string) => {
    const cleaned = city.trim();
    if (!cleaned) return;
    setCityInput(cleaned);
    setNearbyCoords(null);
    setSubmittedCity(cleaned);
    setSuggestionQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setSearchVersion((v) => v + 1);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerCitySearch(cityInput);
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Location access is not supported by this browser. Please type your city instead.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setShowSuggestions(false);
        setSuggestions([]);
        setNearbyCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCityInput('Near my location');
        setSearchVersion((v) => v + 1);
      },
      () => {
        setLocating(false);
        setError('Location permission was denied. Please search for your city by name.');
      },
      { timeout: 10000 }
    );
  };

  if (!MAPS_API_KEY) {
    return (
      <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-8 text-center">
        <Building2 className="w-7 h-7 text-[#0D9488] mx-auto mb-3" />
        <h3 className="text-base font-bold text-[#102B42] dark:text-white">
          Live city hospital lookup requires Google Maps setup
        </h3>
        <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1 max-w-md mx-auto">
          Configure <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> to search real-world hospitals across any city with interactive map pins and directions.
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['places', 'marker', 'core']}
      language="en"
    >
      <div className="space-y-5">
        <MapsLoadStatusNotice />

        {/* Search bar + location button + filters */}
        <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_6px_24px_-12px_rgba(16,43,66,0.08)]">
          <form onSubmit={handleFormSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="live-city-search" className="sr-only">
                Search any city to find hospitals
              </label>
              <input
                id="live-city-search"
                type="text"
                value={cityInput}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  const val = e.target.value;
                  setCityInput(val);
                  setSuggestionQuery(val);
                  setShowSuggestions(true);
                }}
                placeholder={labels.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] text-sm text-[#172B3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="City suggestions"
                  className="absolute z-30 left-0 right-0 mt-1.5 bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-xl shadow-lg overflow-hidden divide-y divide-[#E3E9F0] dark:divide-[#1E3A52]"
                >
                  {suggestions.map((s) => (
                    <li key={s.placeId}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          triggerCitySearch(s.label);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#172B3A] dark:text-slate-100 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A] flex items-center gap-2.5"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                        <span className="truncate">{s.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="submit"
                disabled={loading || !cityInput.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] shadow-sm transition-all disabled:opacity-60 whitespace-nowrap"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>{labels.searchButton}</span>
              </button>
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locating}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] text-[#102B42] dark:text-white text-sm font-medium hover:border-[#0D9488] transition-colors whitespace-nowrap"
              >
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4 text-[#0D9488]" />}
                <span className="hidden sm:inline">{labels.nearMe}</span>
              </button>
            </div>
          </form>

          {/* Popular city shortcuts */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#5B6B7F] dark:text-slate-400 shrink-0 mr-1">
              {labels.popularCities}
            </span>
            {POPULAR_CITIES.map((city) => {
              const isActive =
                !nearbyCoords && submittedCity.trim().toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => triggerCitySearch(city)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 border ${
                    isActive
                      ? 'bg-[#102B42] dark:bg-[#0D9488] text-white border-[#102B42] dark:border-[#0D9488] shadow-xs'
                      : 'bg-[#F5F8FB] dark:bg-[#0B1D2A] text-[#5B6B7F] dark:text-slate-300 border-[#E3E9F0] dark:border-[#1E3A52] hover:border-[#0D9488] hover:text-[#102B42] dark:hover:text-white'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Filter & sort bar */}
          <div className="pt-3 border-t border-[#E3E9F0] dark:border-[#1E3A52] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#5B6B7F] dark:text-slate-400 font-medium">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{labels.filters}</span>
              </span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#172B3A] dark:text-slate-200 font-medium">
                <input
                  type="checkbox"
                  checked={openNowOnly}
                  onChange={(e) => setOpenNowOnly(e.target.checked)}
                  className="rounded accent-[#0D9488]"
                />
                <span>{labels.openNow}</span>
              </label>
              <select
                aria-label="Minimum hospital rating"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-2.5 py-1.5 text-xs text-[#172B3A] dark:text-white"
              >
                <option value={0}>{labels.anyRating}</option>
                <option value={3.5}>3.5+ ★</option>
                <option value={4}>4.0+ ★</option>
                <option value={4.5}>4.5+ ★</option>
              </select>
              <select
                aria-label="Sort hospitals"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as HospitalSortOption)}
                className="rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-2.5 py-1.5 text-xs text-[#172B3A] dark:text-white"
              >
                <option value="relevance">{labels.sortRelevance}</option>
                <option value="rating">{labels.sortRating}</option>
                <option value="reviews">{labels.sortReviews}</option>
              </select>
            </div>
            <p className="text-[#5B6B7F] dark:text-slate-400 tabular-nums">
              {loading
                ? `${submittedCity}...`
                : `${visibleHospitals.length} · ${activeLabel}`}
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setSearchVersion((v) => v + 1)}
              className="text-xs font-semibold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Map + Results Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Hospital list */}
          <div
            className={`lg:col-span-5 space-y-3 overflow-y-auto care-scroll pr-1.5 ${
              compact ? 'max-h-[480px]' : 'max-h-[560px]'
            }`}
          >
            {loading && results.length === 0 ? (
              <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-10 text-center">
                <Loader2 className="w-6 h-6 text-[#0D9488] animate-spin mx-auto mb-2" />
                <p className="text-sm font-medium text-[#102B42] dark:text-white">
                  {labels.searchButton}...
                </p>
              </div>
            ) : visibleHospitals.length === 0 ? (
              <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-10 text-center">
                <Building2 className="w-6 h-6 text-[#5B6B7F] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#102B42] dark:text-white">
                  {labels.noResults}
                </p>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                  {labels.noResultsHint}
                </p>
              </div>
            ) : (
              visibleHospitals.map((hospital) => {
                const isSelected = hospital.id === selectedId;
                const directionsUrl = buildGoogleMapsDirectionsUrl(hospital);
                return (
                  <article
                    key={hospital.id}
                    onClick={() => handleSelectHospital(hospital)}
                    className={`cursor-pointer rounded-2xl border p-4 care-card-hover ${
                      isSelected
                        ? 'bg-white dark:bg-[#102B42] border-[#0D9488] ring-1 ring-[#0D9488]/30 shadow-md'
                        : 'bg-white dark:bg-[#102B42] border-[#E3E9F0] dark:border-[#1E3A52] hover:border-[#0D9488]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm sm:text-base font-bold text-[#102B42] dark:text-white leading-snug">
                        {hospital.name}
                      </h3>
                      {typeof hospital.rating === 'number' && (
                        <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{hospital.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5B6B7F] dark:text-slate-400 tabular-nums">
                      {typeof hospital.userRatingCount === 'number' && (
                        <span>{hospital.userRatingCount.toLocaleString()} {labels.reviews}</span>
                      )}
                      {hospital.isOpenNow === true && (
                        <span className="inline-flex items-center gap-1 text-[#0D9488] font-medium">
                          <Clock className="w-3 h-3" />
                          {labels.openNow}
                        </span>
                      )}
                      {hospital.isOpenNow === false && (
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          Closed now
                        </span>
                      )}
                      {hospital.businessStatus === 'OPERATIONAL' && hospital.isOpenNow === undefined && (
                        <span className="text-[#0D9488] font-medium">{labels.operational}</span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-[#5B6B7F] dark:text-slate-300 flex items-start gap-1.5 leading-relaxed">
                      <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
                      <span>{hospital.address}</span>
                    </p>

                    <div className="mt-3 pt-3 border-t border-[#E3E9F0] dark:border-[#1E3A52] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-[#102B42] dark:text-slate-200">
                        {hospital.phone && (
                          <a
                            href={`tel:${hospital.phone.replace(/\s+/g, '')}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 hover:text-[#0D9488] tabular-nums"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{hospital.phone}</span>
                          </a>
                        )}
                        {hospital.website && (
                          <a
                            href={hospital.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 hover:text-[#0D9488]"
                          >
                            <Globe className="w-3 h-3" />
                            <span>{labels.website}</span>
                          </a>
                        )}
                      </div>
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{labels.directions}</span>
                      </a>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Interactive Google Map */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#E3E9F0] dark:bg-[#0B1D2A] shadow-[0_8px_30px_-14px_rgba(16,43,66,0.14)]">
            <div className={compact ? 'h-[420px] lg:h-[480px] w-full' : 'h-[420px] lg:h-[560px] w-full'}>
              <GoogleMap
                defaultCenter={DEFAULT_CENTER}
                defaultZoom={11}
                mapId="DEMO_MAP_ID"
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={true}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <PlacesSearchController
                  queryKey={queryKey}
                  cityInput={submittedCity}
                  language={language}
                  nearbyCoords={nearbyCoords}
                  openNowOnly={openNowOnly}
                  panTarget={panTarget}
                  onResults={handleResults}
                  onLoading={setLoading}
                  onError={setError}
                  onSuggestions={setSuggestions}
                  suggestionQuery={suggestionQuery}
                />
                {visibleHospitals.map((hospital) => (
                  <HospitalMarker
                    key={hospital.id}
                    hospital={hospital}
                    isSelected={hospital.id === selectedId}
                    labels={labels}
                    onSelect={() => handleSelectHospital(hospital)}
                    onCloseInfo={() => setSelectedId(null)}
                  />
                ))}
              </GoogleMap>
            </div>
            <div className="px-4 py-2.5 bg-white dark:bg-[#102B42] border-t border-[#E3E9F0] dark:border-[#1E3A52] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6B7F] dark:text-slate-400">
              <span>{labels.poweredBy}</span>
              <span>{labels.emergencyNote}</span>
            </div>
          </div>
        </div>
      </div>
    </APIProvider>
  );
}
