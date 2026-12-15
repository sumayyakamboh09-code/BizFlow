const API = "/api";

export async function request(path, options = {}) {
  const token = localStorage.getItem("bizflow_token");
  const business = localStorage.getItem("bizflow_business");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(business ? { "X-Business-ID": business } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
