/**
 * Geocoding utility using MapTiler API
 * Converts postcode to latitude and longitude coordinates
 */

export interface GeocodeResult {
  lat: number | null;
  lng: number | null;
  error?: string;
}

/**
 * Geocode a postcode using MapTiler API
 * @param postcode - The postcode/ZIP code to geocode
 * @param state - Optional state code for better accuracy (US states)
 * @returns Promise with latitude and longitude, or null if not found
 */
export async function geocodePostcode(
  postcode: string,
  state?: string
): Promise<GeocodeResult> {
  // For client-side usage, use the API route instead
  if (typeof window !== 'undefined') {
    try {
      const response = await fetch('/api/geocode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ postcode, state }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { lat: null, lng: null, error: errorData.error || 'Failed to geocode' };
      }

      const data = await response.json();
      return { lat: data.lat, lng: data.lng, error: data.error };
    } catch (error: any) {
      console.error('Client-side geocoding error:', error);
      return { lat: null, lng: null, error: error.message || 'Failed to geocode postcode' };
    }
  }

  // Server-side geocoding
  return geocodePostcodeServer(postcode, state);
}

/**
 * Server-side geocoding function
 * This should only be called from server-side code (API routes, server components)
 */
export async function geocodePostcodeServer(
  postcode: string,
  state?: string
): Promise<GeocodeResult> {
  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY || process.env.MAPTILER_API_KEY;

  if (!apiKey) {
    console.error("MapTiler API key not configured");
    return { lat: null, lng: null, error: "Geocoding service not configured. Please set NEXT_PUBLIC_MAPTILER_API_KEY or MAPTILER_API_KEY environment variable." };
  }

  if (!postcode || postcode.trim() === "") {
    return { lat: null, lng: null, error: "Postcode is required" };
  }

  try {
    // Build search query - prefer US postcodes with state if provided
    let query = postcode.trim();
    if (state && state.length === 2) {
      // For US, combine postcode with state for better accuracy
      query = `${postcode}, ${state}, USA`;
    }

    // MapTiler Geocoding API endpoint
    // Official endpoint format: https://api.maptiler.com/geocoding/{query}.json?key=YOUR_API_KEY
    const encodedQuery = encodeURIComponent(query);
    const url = `https://api.maptiler.com/geocoding/${encodedQuery}.json?key=${apiKey}&limit=1`;

    console.log('Geocoding request:', { query, url: url.replace(apiKey, '***') });

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }
      
      console.error('MapTiler API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
        url: url.replace(apiKey, '***'),
      });

      // Handle specific error codes
      if (response.status === 430 || response.status === 401 || response.status === 403) {
        return {
          lat: null,
          lng: null,
          error: `Invalid MapTiler API key (Error ${response.status}). Please verify your NEXT_PUBLIC_MAPTILER_API_KEY environment variable is correct and has geocoding permissions.`,
        };
      }
      
      return {
        lat: null,
        lng: null,
        error: `MapTiler API error: ${response.status} ${response.statusText} - ${errorData.message || errorText}`,
      };
    }

    const data = await response.json();

    if (!data.features || data.features.length === 0) {
      console.warn(`No geocoding results found for postcode: ${postcode}`);
      return { lat: null, lng: null, error: "Postcode not found" };
    }

    // Get the first result (most relevant)
    const feature = data.features[0];
    const [lng, lat] = feature.geometry.coordinates;

    if (typeof lat !== "number" || typeof lng !== "number") {
      throw new Error("Invalid coordinates returned from geocoding API");
    }

    console.log('Lat:', lat, 'Lng:', lng);
    return { lat, lng };
  } catch (error: any) {
    console.error("Geocoding error:", error);
    return {
      lat: null,
      lng: null,
      error: error.message || "Failed to geocode postcode",
    };
  }
}

