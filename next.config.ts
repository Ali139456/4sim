import type { NextConfig } from "next";
import { serverSyncConfigured } from "./src/lib/supabase/syncConfig";

const nextConfig: NextConfig = {
  env: {
    // Only a yes/no reaches the browser, so it can skip /api/sync when the server can't serve it.
    NEXT_PUBLIC_SERVER_SYNC: serverSyncConfigured(process.env) ? "1" : "",
  },
};

export default nextConfig;
