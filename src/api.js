const API_BASE = "http://localhost:8081";

function buildQuery(params = {}) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.append(k, v);
  });
  return p.toString();
}

export async function getRecipes({ page = 1, limit = 10 }) {
  const qs = buildQuery({ page, limit });
  const res = await fetch(`${API_BASE}/api/recipes?${qs}`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  return res.json();
}

export async function searchRecipes({
  title,
  cuisine,
  calories,
  total_time,
  rating,
  page = 1,
  limit = 10,
}) {
  const qs = buildQuery({
    title,
    cuisine,
    calories,
    total_time,
    rating,
    page,
    limit,
  });
  const res = await fetch(`${API_BASE}/api/recipes/search?${qs}`);
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  return res.json();
}
