(function () {
  const config = window.ZARKA_SUPABASE_CONFIG || {};
  const projectUrl = typeof config.projectUrl === 'string' ? config.projectUrl.trim() : '';
  const publishableKey = typeof config.publishableKey === 'string' ? config.publishableKey.trim() : '';
  let clientPromise;
  let publicClientPromise;
  let supabaseSdkPromise;

  function isSafePublicKey(key) {
    if (!key || key.startsWith('sb_secret_')) return false;
    if (key.startsWith('sb_publishable_')) return true;

    const tokenParts = key.split('.');
    if (tokenParts.length !== 3) return false;

    try {
      const payload = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = payload + '='.repeat((4 - payload.length % 4) % 4);
      const claims = JSON.parse(atob(paddedPayload));
      return claims.role === 'anon';
    } catch (error) {
      return false;
    }
  }

  function isValidProjectUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
    } catch (error) {
      return false;
    }
  }

  function isConfigured() {
    return isValidProjectUrl(projectUrl) && isSafePublicKey(publishableKey);
  }

  async function getClient() {
    if (!isConfigured()) {
      throw new Error('Supabase is not configured with a project URL and a safe publishable key.');
    }

    if (!clientPromise) {
      clientPromise = loadSupabaseSdk()
        .then(({ createClient }) => createClient(projectUrl, publishableKey, {
          auth: {
            autoRefreshToken: true,
            detectSessionInUrl: true,
            persistSession: true
          }
        }))
        .catch((error) => {
          clientPromise = undefined;
          console.error('Supabase client could not be loaded:', error);
          throw new Error('The secure database client could not load. Check the connection and host this site over HTTPS.');
        });
    }

    return clientPromise;
  }

  async function getPublicClient() {
    if (!isConfigured()) {
      throw new Error('Supabase is not configured with a project URL and a safe publishable key.');
    }

    if (!publicClientPromise) {
      publicClientPromise = loadSupabaseSdk()
        .then(({ createClient }) => createClient(projectUrl, publishableKey, {
          auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false,
            storageKey: 'zarka-imaad-public-client'
          }
        }))
        .catch((error) => {
          publicClientPromise = undefined;
          console.error('Public Supabase client could not be loaded:', error);
          throw new Error('The secure database client could not load. Check the connection and host this site over HTTPS.');
        });
    }

    return publicClientPromise;
  }

  function loadSupabaseSdk() {
    if (!supabaseSdkPromise) {
      supabaseSdkPromise = import('https://esm.sh/@supabase/supabase-js@2')
        .catch((error) => {
          supabaseSdkPromise = undefined;
          throw error;
        });
    }
    return supabaseSdkPromise;
  }

  window.friendshipSupabase = { getClient, getPublicClient, isConfigured };
})();
