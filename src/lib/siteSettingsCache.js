import { supabase } from './supabase';

let cachedSettings = null;
let inflightPromise = null;

/**
 * Fetches global site_settings (row id=1) once per session and deduplicates
 * concurrent requests across components (Navbar, Contact, Footer).
 */
export async function getSiteSettings() {
  if (cachedSettings) {
    return cachedSettings;
  }
  if (inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single()
    .then(({ data, error }) => {
      if (!error && data) {
        cachedSettings = data;
      }
      return cachedSettings;
    })
    .catch((err) => {
      console.warn('Error fetching site settings:', err);
      return null;
    })
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

/**
 * Clears cached settings after an Admin update so fresh values are fetched.
 */
export function invalidateSiteSettingsCache() {
  cachedSettings = null;
  inflightPromise = null;
}
