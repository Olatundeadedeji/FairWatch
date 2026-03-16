import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { api } from "../api";

/**
 * A key performance indicator card with color-coded status border.
 *
 * @param {Object} props
 * @param {string} props.title - The metric label.
 * @param {string|number|null} props.value - The metric value to display.
 * @param {string} [props.unit] - Optional unit suffix (e.g., "%", "ms").
 * @param {"good"|"warn"|"bad"} [props.status] - Status level for border color.
 * @returns {JSX.Element} The KPI card element.
 */
function KPICard({ title, value, unit, status }) {
  const statusColors = {
    good: "#2f855a",
    warn: "#dd6b20",
    bad: "#e53e3e",
  };
  return (
    <div className="kpi-card" style={{ borderLeft: `3px solid ${statusColors[status] || "#cbd5e0"}` }}>
      <div className="kpi-title">{title}</div>
      <div className="kpi-value">
        {value !== null && value !== undefined ? value : "—"}
        {unit && <span className="kpi-unit">{unit}</span>}
      </div>
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e8ecf1",
  borderRadius: "6px",
  color: "#1a2332",
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
};

/**
 * Dashboard page displaying model health KPIs and trend charts.
 *
 * Shows accuracy, drift, latency, missing rate, active alerts, and
 * 24h prediction volume for the selected model, with configurable
 * time-range trend charts.
 *
 * @returns {JSX.Element} The dashboard page.
 */
export default function DashboardPage() {
  const [summaries, setSummaries] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [days, setDays] = useState(7);

  useEffect(() => {
    api.getSummary().then((data) => {
      setSummaries(data);
      if (data.length > 0) setSelectedModel(data[0].model_id);
    });
  }, []);

  useEffect(() => {
    if (selectedModel) {
      api.getMetrics(selectedModel, days).then(setMetrics);
    }
  }, [selectedModel, days]);

  const current = summaries.find((s) => s.model_id === selectedModel);

  const chartData = metrics.map((m) => ({
    time: new Date(m.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    accuracy: +(m.accuracy * 100).toFixed(1),
    drift: +m.drift_score.toFixed(3),
    latency: +m.p95_latency_ms.toFixed(0),
  }));

  return (
    <div>
      <div className="page-header">
        <h2>Model Health </h2>
        <select
          value={selectedModel || ""}
          onChange={(e) => setSelectedModel(Number(e.target.value))}
        >
          {summaries.map((s) => (
            <option key={s.model_id} value={s.model_id}>
              {s.model_name}
            </option>
          ))}
        </select>
      </div>

      {current && (
        <div className="kpi-grid">
          <KPICard
            title="Accuracy"
            value={current.latest_accuracy ? (current.latest_accuracy * 100).toFixed(1) : null}
            unit="%"
            status={current.latest_accuracy > 0.85 ? "good" : current.latest_accuracy > 0.75 ? "warn" : "bad"}
          />
          <KPICard
            title="Drift Score"
            value={current.latest_drift?.toFixed(3)}
            status={current.latest_drift < 0.1 ? "good" : current.latest_drift < 0.2 ? "warn" : "bad"}
          />
          <KPICard
            title="P95 Latency"
            value={current.latest_latency?.toFixed(0)}
            unit="ms"
            status={current.latest_latency < 500 ? "good" : current.latest_latency < 1000 ? "warn" : "bad"}
          />
          <KPICard
            title="Missing Rate"
            value={current.latest_missing_rate ? (current.latest_missing_rate * 100).toFixed(1) : null}
            unit="%"
            status={current.latest_missing_rate < 0.03 ? "good" : current.latest_missing_rate < 0.06 ? "warn" : "bad"}
          />
          <KPICard
            title="Active Alerts"
            value={current.active_alerts}
            status={current.active_alerts === 0 ? "good" : current.active_alerts <= 2 ? "warn" : "bad"}
          />
          <KPICard
            title="Predictions (24h)"
            value={current.total_predictions_24h?.toLocaleString()}
          />
        </div>
      )}

      <div className="chart-controls">
        <span>Trend period:</span>
        {[7, 14, 30].map((d) => (
          <button
            key={d}
            className={days === d ? "active" : ""}
            onClick={() => setDays(d)}
          >
            {d}d
          </button>
        ))}
      </div>

      <div className="chart-row">
        <div className="chart-box">
          <h3>Accuracy Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
              <XAxis dataKey="time" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <YAxis domain={[60, 100]} fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="accuracy" stroke="#2b6cb0" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-box">
          <h3>Drift Score Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
              <XAxis dataKey="time" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <YAxis fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="drift" stroke="#dd6b20" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-box">
          <h3>P95 Latency Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
              <XAxis dataKey="time" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <YAxis fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="latency" stroke="#805ad5" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
