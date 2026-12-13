/**
 * Location helpers for the address form.
 *
 * Uses the browser Geolocation API on web and falls back to a clear error
 * message when permission is denied or the platform has no geolocation.
 * Reverse geocoding uses OpenStreetMap Nominatim.
 */

export type PlaceDetails = {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  displayName?: string;
};

type Coords = { latitude: number; longitude: number };

function getCurrentPosition(): Promise<Coords> {
  const geo =
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? navigator.geolocation : null;

  if (!geo) {
    throw new Error('Location is not available in this browser. Enter your address manually.');
  }

  return new Promise((resolve, reject) => {
    geo.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      (error) => {
        if (error.code === 1) {
          reject(new Error('Location permission was blocked. Allow it in your browser, or type the address.'));
        } else if (error.code === 3) {
          reject(new Error('Location lookup timed out. Try again or type the address.'));
        } else {
          reject(new Error('Could not read your location. Type the address instead.'));
        }
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  });
}

export async function detectAddress(): Promise<PlaceDetails> {
  const { latitude, longitude } = await getCurrentPosition();

  const url =
    'https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1' +
    `&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`;

  let payload: unknown = null;
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (response.ok) payload = await response.json();
  } catch {
    payload = null;
  }

  const data = (payload ?? {}) as {
    display_name?: string;
    address?: Record<string, string | undefined>;
  };
  const address = data.address ?? {};

  const street = [address.house_number, address.road].filter(Boolean).join(' ');
  const area =
    address.neighbourhood ||
    address.suburb ||
    address.residential ||
    address.quarter ||
    address.city_district ||
    '';

  const postcode = (address.postcode || '').replace(/\s+/g, '');
  const pincode = /^\d{6}$/.test(postcode) ? postcode : undefined;

  const line1 = street || area || data.display_name?.split(',')[0] || '';
  const city = address.city || address.town || address.village || address.county || '';
  const state = address.state || '';

  if (!line1 && !city) {
    throw new Error('Located you, but no street address was found. Type the address manually.');
  }

  return {
    line1: line1 || undefined,
    line2: area && street ? area : undefined,
    city: city || undefined,
    state: state || undefined,
    pincode,
    displayName: data.display_name,
  };
}
