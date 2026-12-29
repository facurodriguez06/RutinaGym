function createSupabaseRestClient(env, { token, fetchImpl = globalThis.fetch } = {}) {
  const url = String(env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const key = token ? String(env.SUPABASE_ANON_KEY || serviceKey).trim() : serviceKey;

  function hasSupabaseConfig() {
    return Boolean(url && key);
  }

  async function supabaseFetch(path, options = {}) {
    if (!hasSupabaseConfig()) throw new Error("Supabase server config missing");

    const response = await fetchImpl(`${url}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${token || key}`,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(text || `Supabase request failed (${response.status})`);
    }

    if (response.status === 204) return null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) return response.json();
    return response.text();
  }

  return { hasSupabaseConfig, supabaseFetch };
}

const env = typeof process === "undefined" ? {} : process.env;
module.exports = { ...createSupabaseRestClient(env), createSupabaseRestClient };
