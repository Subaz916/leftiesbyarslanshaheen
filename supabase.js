    const SUPABASE_URL = "https://plzjuxywmxojgarqacgd.supabase.co";
    const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsemp1eHl3bXhvamdhcnFhY2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NjI2NzQsImV4cCI6MjExMTMzODY3NH0.a2IW1mDS0nkeUEuAjOt9cd8rPnHNEJBEsLNj9J_wTHM";
    const SUPABASE_STATE_ID = 1;
    const SUPABASE_STATE_TABLE = "store_state";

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
