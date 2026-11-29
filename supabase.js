    const SUPABASE_URL = "https://plzjuxywmxojgarqacgd.supabase.co";
    const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsemp1eHl3bXhvamdhcnFhY2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NjI2NzQsImV4cCI6MjExMTMzODY3NH0.a2IW1mDS0nkeUEuAjOt9cd8rPnHNEJBEsLNj9J_wTHM";
    const SUPABASE_STATE_ID = 1;
    const SUPABASE_STATE_TABLE = "store_state";
    const SUPABASE_ANALYTICS_TABLE = "analytics_events";
    const SUPABASE_STORAGE_BUCKET = "product-images";
    const STORE_CACHE_DB_NAME = "lefties-store-cache";
    const STORE_CACHE_STORE_NAME = "state";
    const STORE_CACHE_KEY = "current";

    function supabaseConfigured() {
      return SUPABASE_URL.indexOf("YOUR_PROJECT_ID") === -1 && SUPABASE_ANON_KEY.indexOf("YOUR_SUPABASE_ANON_KEY") === -1;
    }

    const supabaseClient = typeof supabase !== "undefined" && supabaseConfigured()
      ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;

    async function loadStoreStateFromSupabase() {
      if (!supabaseClient) return null;
      const result = await supabaseClient
        .from(SUPABASE_STATE_TABLE)
        .select("data")
        .eq("id", SUPABASE_STATE_ID)
        .maybeSingle();

      if (result.error) throw result.error;
      return result.data && result.data.data ? result.data.data : null;
    }

    async function saveStoreStateToSupabase(state) {
      if (!supabaseClient) return;
      const result = await supabaseClient
        .from(SUPABASE_STATE_TABLE)
        .upsert({
          id: SUPABASE_STATE_ID,
          data: state,
          updated_at: new Date().toISOString()
        }, { onConflict: "id" });

      if (result.error) throw result.error;
    }

    async function saveAnalyticsEvent(event) {
      if (!supabaseClient) return false;
      const result = await supabaseClient
        .from(SUPABASE_ANALYTICS_TABLE)
        .insert([event]);
      return !result.error;
    }

    async function loadAnalyticsEvents(since = "", limit = 5000) {
      if (!supabaseClient) return [];
      let query = supabaseClient
        .from(SUPABASE_ANALYTICS_TABLE)
        .select("*");
      if (since) query = query.gte("occurred_at", since);
      query = query
        .order("occurred_at", { ascending: false })
        .limit(limit);
      const result = await query;
      if (result.error) return [];
      return Array.isArray(result.data) ? result.data : [];
    }

    function storageImagePath(file, folder) {
      const rawName = String(file && file.name || "image").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
      const extension = String(rawName.split(".").pop() || "bin").replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
      const prefix = String(folder || "products").replace(/[^a-z0-9_-]/g, "") || "products";
      return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
    }

    async function uploadImageToSupabase(file, folder = "products") {
      if (!supabaseClient || !file) return null;
      const path = storageImagePath(file, folder);
      const result = await supabaseClient.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(path, file, {
          contentType: file.type || "application/octet-stream",
          cacheControl: "31536000",
          upsert: false
        });

      if (result.error) return null;
      const publicURL = supabaseClient.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(path);
      return publicURL.data && publicURL.data.publicUrl
        ? publicURL.data.publicUrl
        : `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/${path}`;
    }

    function openStoreCache() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
          reject(new Error("IndexedDB unavailable"));
          return;
        }
        const request = indexedDB.open(STORE_CACHE_DB_NAME, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_CACHE_STORE_NAME)) db.createObjectStore(STORE_CACHE_STORE_NAME);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    async function loadStoreStateCache() {
      let db = null;
      try {
        db = await openStoreCache();
        return await new Promise((resolve, reject) => {
          const request = db.transaction(STORE_CACHE_STORE_NAME, "readonly").objectStore(STORE_CACHE_STORE_NAME).get(STORE_CACHE_KEY);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
      } catch (error) {
        return null;
      } finally {
        if (db) db.close();
      }
    }

    async function saveStoreStateCache(state) {
      let db = null;
      try {
        db = await openStoreCache();
        await new Promise((resolve, reject) => {
          const transaction = db.transaction(STORE_CACHE_STORE_NAME, "readwrite");
          transaction.objectStore(STORE_CACHE_STORE_NAME).put(state, STORE_CACHE_KEY);
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
        });
      } catch (error) {
        return;
      } finally {
        if (db) db.close();
      }
    }
