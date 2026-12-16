import { createClient } from "@supabase/supabase-js";

const ENV_URL = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_URL : undefined;
const ENV_KEY =
  typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_ANON_KEY : undefined;

const SUPABASE_URL = ENV_URL || "https://cetwnackkrrlmbuavtcq.supabase.co";
const SUPABASE_ANON_KEY = ENV_KEY || "sb_publishable_9fFVHmdmxCYk3eSaZQDvUg_50YdtarG";

export const isSupabaseEnvConfigured = Boolean(ENV_URL && ENV_KEY);

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
