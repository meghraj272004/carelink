import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  buildHospitalSearchQuery,
  filterAndSortLiveHospitals,
  isMapsQuotaError,
  type LiveHospitalResult,
} from './mapsHelpers';

const sampleHospitals: LiveHospitalResult[] = [
  {
    id: 'place-1',
    name: 'City General',
    address: '10 Main Rd',
    cityLabel: 'Pune',
    location: { lat: 18.52, lng: 73.85 },
    rating: 4.1,
    userRatingCount: 1200,
    isOpenNow: true,
  },
  {
    id: 'place-2',
    name: 'Apex Heart',
    address: '20 Park Ave',
    cityLabel: 'Pune',
    location: { lat: 18.53, lng: 73.86 },
    rating: 4.8,
    userRatingCount: 450,
    isOpenNow: false,
  },
  {
    id: 'place-3',
    name: 'Unity Care',
    address: '30 Ring Rd',
    cityLabel: 'Pune',
    location: { lat: 18.54, lng: 73.87 },
    rating: 4.5,
    userRatingCount: 3100,
    isOpenNow: true,
  },
];

test('buildHospitalSearchQuery appends hospitals in city cleanly', () => {
  assert.equal(buildHospitalSearchQuery('  Pune  '), 'hospitals in Pune');
  assert.equal(buildHospitalSearchQuery('Jaipur hospitals'), 'Jaipur hospitals');
  assert.equal(buildHospitalSearchQuery('   '), '');
});

test('filterAndSortLiveHospitals filters by openNow and minRating and sorts by rating', () => {
  const result = filterAndSortLiveHospitals(sampleHospitals, {
    openNowOnly: true,
    minRating: 4.2,
    sortBy: 'rating',
  });
  assert.deepEqual(result.map((r) => r.id), ['place-3']);
});

test('filterAndSortLiveHospitals sorts by review count descending', () => {
  const result = filterAndSortLiveHospitals(sampleHospitals, {
    openNowOnly: false,
    minRating: 0,
    sortBy: 'reviews',
  });
  assert.deepEqual(result.map((r) => r.id), ['place-3', 'place-1', 'place-2']);
});

test('buildGoogleMapsDirectionsUrl prefers verified googleMapsUri and falls back safely', () => {
  assert.equal(
    buildGoogleMapsDirectionsUrl({
      id: 'place-1',
      name: 'City General',
      location: { lat: 18.52, lng: 73.85 },
      googleMapsUri: 'https://maps.google.com/?cid=12345',
    }),
    'https://maps.google.com/?cid=12345'
  );
  const fallback = buildGoogleMapsDirectionsUrl({
    id: 'place-2',
    name: 'Apex Heart',
    location: { lat: 18.53, lng: 73.86 },
  });
  assert.ok(fallback.startsWith('https://www.google.com/maps/search/?'));
  assert.ok(fallback.includes('query_place_id=place-2'));
});

test('isMapsQuotaError catches quota codes without false positives', () => {
  assert.equal(isMapsQuotaError(new Error('RESOURCE_EXHAUSTED')), true);
  assert.equal(isMapsQuotaError({ status: 429 }), true);
  assert.equal(isMapsQuotaError(new Error('No places found')), false);
  assert.equal(isMapsQuotaError(null), false);
});
