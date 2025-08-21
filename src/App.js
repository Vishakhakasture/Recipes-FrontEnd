import { useEffect, useMemo, useState } from "react";
import { getRecipes, searchRecipes } from "./api";
import "./App.css";

const STAR = "★";
const EMPTY = "☆";

function toStars(rating) {
  if (!rating && rating !== 0) return "";
  const n = Math.round(rating);
  return STAR.repeat(n) + EMPTY.repeat(5 - n);
}

function fmtMins(mins) {
  if (mins == null) return "-";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function NutrientsTable({ nutrients }) {
  if (!nutrients) return null;
  let node = null;
  try {
    node = typeof nutrients === "string" ? JSON.parse(nutrients) : nutrients;
  } catch (e) {
    return <div className="badge">No nutrition data</div>;
  }
  const rows = Object.entries(node || {});
  if (!rows.length) return <div className="badge">No nutrition data</div>;
  return (
    <table className="nutrition">
      <thead>
        <tr>
          <th>Nutrient</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td style={{ textTransform: "capitalize" }}>
              {k.replace("Content", "")}
            </td>
            <td>{String(v)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function App() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState({
    content: [],
    totalPages: 0,
    totalElements: 0,
    number: 0,
    size: limit,
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // filters
  const [title, setTitle] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [caloriesLTE, setCaloriesLTE] = useState(""); // number only
  const [totalTimeLTE, setTotalTimeLTE] = useState(""); // number only
  const [ratingGTE, setRatingGTE] = useState(""); // number only

  // drawer
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const hasFilters = useMemo(() => {
    return !!(title || cuisine || caloriesLTE || totalTimeLTE || ratingGTE);
  }, [title, cuisine, caloriesLTE, totalTimeLTE, ratingGTE]);

  async function load() {
    setLoading(true);
    setErr("");
    try {
      if (hasFilters) {
        const result = await searchRecipes({
          title: title || undefined,
          cuisine: cuisine || undefined,
          calories: caloriesLTE ? `<=${caloriesLTE}` : undefined,
          total_time: totalTimeLTE ? `<=${totalTimeLTE}` : undefined,
          rating: ratingGTE ? `>=${ratingGTE}` : undefined,
          page,
          limit,
        });
        setData(result);
      } else {
        const result = await getRecipes({ page, limit });
        setData(result);
      }
    } catch (e) {
      setErr(e.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  function onApplyFilters() {
    setPage(1);
    load();
  }
  function onClearFilters() {
    setTitle("");
    setCuisine("");
    setCaloriesLTE("");
    setTotalTimeLTE("");
    setRatingGTE("");
    setPage(1);
    setTimeout(() => load(), 0);
  }

  function openDrawer(rec) {
    setSelected(rec);
    setOpen(true);
  }

  const rows = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;
  const currentPage = page;
  const total = data?.totalElements ?? rows.length;

  return (
    <div className="app-wrap">
      <div className="app-title">RECIPES APP</div>
      <div className="card">
        <div className="header">
          <div className="title">🍲 Recipes</div>
          <div className="badge">{total.toLocaleString()} total</div>
        </div>

        {/* Filters */}
        <div className="filters">
          <input
            className="input"
            placeholder="Search title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="input"
            placeholder="Cuisine (exact)"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
          />
          <input
            className="input"
            placeholder="Calories ≤ e.g. 400"
            value={caloriesLTE}
            onChange={(e) => setCaloriesLTE(e.target.value.replace(/\D/g, ""))}
          />
          <input
            className="input"
            placeholder="Total time ≤ e.g. 120"
            value={totalTimeLTE}
            onChange={(e) => setTotalTimeLTE(e.target.value.replace(/\D/g, ""))}
          />
          <input
            className="input"
            placeholder="Rating ≥ e.g. 4.5"
            value={ratingGTE}
            onChange={(e) => setRatingGTE(e.target.value)}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="button primary"
              onClick={onApplyFilters}
              disabled={loading}
            >
              Apply
            </button>
            <button
              className="button ghost"
              onClick={onClearFilters}
              disabled={loading}
            >
              Clear
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: "38%" }}>Title</th>
                <th style={{ width: "18%" }}>Cuisine</th>
                <th style={{ width: "14%" }}>Rating</th>
                <th style={{ width: "14%" }}>Total Time</th>
                <th style={{ width: "10%" }}>Serves</th>
                <th style={{ width: "6%" }}>ID</th>
              </tr>
            </thead>
            <tbody>
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ color: "var(--muted)" }}>
                    No results.
                  </td>
                </tr>
              )}
              {rows.map((rec) => (
                <tr
                  key={rec.id}
                  onClick={() => openDrawer(rec)}
                  title="Click for details"
                >
                  <td>{rec.title || "-"}</td>
                  <td>{rec.cuisine || "-"}</td>
                  <td className="rating">
                    <span className="stars">{toStars(rec.rating ?? 0)}</span>{" "}
                    <span style={{ color: "var(--muted)" }}>
                      {rec.rating ?? "-"}
                    </span>
                  </td>
                  <td>{fmtMins(rec.totalTime)}</td>
                  <td>{rec.serves || "-"}</td>
                  <td>{rec.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pager */}
        <div className="pager">
          <div className="left">
            <button
              className="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={loading || currentPage <= 1}
            >
              ← Prev
            </button>
            <button
              className="button"
              onClick={() =>
                setPage((p) =>
                  totalPages ? Math.min(totalPages, p + 1) : p + 1
                )
              }
              disabled={
                loading ||
                (totalPages ? currentPage >= totalPages : rows.length < limit)
              }
            >
              Next →
            </button>
          </div>
          <div className="right">
            <span style={{ color: "var(--muted)" }}>Page</span>
            <input
              className="input"
              style={{ width: 70 }}
              type="number"
              min={1}
              value={currentPage}
              onChange={(e) =>
                setPage(Math.max(1, parseInt(e.target.value || "1", 10)))
              }
            />
            <span style={{ color: "var(--muted)" }}>/ {totalPages || "?"}</span>
            <span style={{ width: 16 }} />
            <select
              className="select"
              value={limit}
              onChange={(e) => {
                setLimit(parseInt(e.target.value, 10));
                setPage(1);
              }}
            >
              {[10, 15, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
        </div>

        {err && (
          <div style={{ color: "var(--danger)", marginTop: 8 }}>
            Error: {err}
          </div>
        )}
        {loading && (
          <div style={{ color: "var(--muted)", marginTop: 8 }}>Loading…</div>
        )}
      </div>

      {/* Drawer */}
      {open && selected && (
        <div className="drawer">
          <button className="close" onClick={() => setOpen(false)}>
            Close ✕
          </button>
          <h2>{selected.title || "Untitled"}</h2>
          <div className="sub">
            {selected.cuisine || "—"} ·{" "}
            <span className="stars">{toStars(selected.rating ?? 0)}</span>{" "}
            {selected.rating ?? "-"}
          </div>

          <div className="kv">
            <div style={{ color: "var(--muted)" }}>Total time</div>
            <div>{fmtMins(selected.totalTime)}</div>

            <div style={{ color: "var(--muted)" }}>Prep time</div>
            <div>{fmtMins(selected.prepTime)}</div>

            <div style={{ color: "var(--muted)" }}>Cook time</div>
            <div>{fmtMins(selected.cookTime)}</div>

            <div style={{ color: "var(--muted)" }}>Serves</div>
            <div>{selected.serves || "-"}</div>
          </div>

          <div className="section">
            <h3>Description</h3>
            <div style={{ whiteSpace: "pre-wrap" }}>
              {selected.description || "—"}
            </div>
          </div>

          <div className="section">
            <h3>Nutrition</h3>
            <NutrientsTable nutrients={selected.nutrients} />
          </div>
        </div>
      )}
    </div>
  );
}
