import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line,
} from "recharts";
import { api } from "../api";

const COLORS = ["#2b6cb0", "#e53e3e", "#2f855a", "#dd6b20", "#805ad5", "#0987a0"];

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e8ecf1",
  borderRadius: "6px",
  color: "#1a2332",
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
};

/**
 * Fairness monitoring page with cross-segment equity analysis.
 *
 * Displays accuracy and error rate comparisons across demographic
 * segments, a 30-day accuracy trend by segment value, and a detailed
 * breakdown table. Highlights accuracy gaps exceeding 5%.
 *
 * @returns {JSX.Element} The fairness analysis page.
 */
export default function FairnessPage() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [segments, setSegments] = useState({});
  const [selectedSegment, setSelectedSegment] = useState("");
  const [comparison, setComparison] = useState([]);
  const [trendData, setTrendData] = useState([]);

  useEffect(() => {
    api.getModels().then((data) => {
      setModels(data);
      if (data.length > 0) setSelectedModel(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (selectedModel) {
      api.getSegments(selectedModel).then((segs) => {
        setSegments(segs);
        const first = Object.keys(segs)[0];
        if (first) setSelectedSegment(first);
      });
    }
  }, [selectedModel]);

  useEffect(() => {
    if (selectedModel && selectedSegment) {
      api.getLatestComparison(selectedModel, selectedSegment).then(setComparison);
      api.getFairness(selectedModel, selectedSegment, 30).then((data) => {
        const byDate = {};
        data.forEach((d) => {
          const date = new Date(d.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
          if (!byDate[date]) byDate[date] = { date };
          byDate[date][d.segment_value] = +(d.accuracy * 100).toFixed(1);
        });
        setTrendData(Object.values(byDate).reverse());
      });
    }
  }, [selectedModel, selectedSegment]);

  const barData = comparison.map((c) => ({
    segment: c.segment_value,
    accuracy: +(c.accuracy * 100).toFixed(1),
    error_rate: +(c.error_rate * 100).toFixed(1),
    fpr: +(c.false_positive_rate * 100).toFixed(1),
    fnr: +(c.false_negative_rate * 100).toFixed(1),
    count: c.prediction_count,
  }));

  const accuracies = barData.map((d) => d.accuracy);
  const maxGap = accuracies.length > 0 ? (Math.max(...accuracies) - Math.min(...accuracies)).toFixed(1) : 0;
  const segValues = segments[selectedSegment] || [];

  return (
    <div>
      <div className="page-header">
        <h2>Fairness Monitor</h2>
        <div className="header-controls">
          <select
            value={selectedModel || ""}
            onChange={(e) => setSelectedModel(Number(e.target.value))}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <select
            value={selectedSegment}
            onChange={(e) => setSelectedSegment(e.target.value)}
          >
            {Object.keys(segments).map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>
      </div>

      {barData.length > 0 && (
        <div className="fairness-summary">
          <div className={`gap-indicator ${Number(maxGap) > 5 ? "gap-warn" : "gap-ok"}`}>
            Accuracy gap: <strong>{maxGap}%</strong>
            {Number(maxGap) > 5 && <span className="gap-badge">Needs Review</span>}
          </div>
        </div>
      )}

      <div className="chart-row">
        <div className="chart-box">
          <h3>Accuracy by {selectedSegment.replace(/_/g, " ")}</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
              <XAxis dataKey="segment" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <YAxis domain={[50, 100]} fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(43,108,176,0.04)" }} />
              <Bar dataKey="accuracy" fill="#2b6cb0" name="Accuracy %" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-box">
          <h3>Error Rates by {selectedSegment.replace(/_/g, " ")}</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
              <XAxis dataKey="segment" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <YAxis fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(43,108,176,0.04)" }} />
              <Legend />
              <Bar dataKey="fpr" fill="#dd6b20" name="False Positive %" radius={[3, 3, 0, 0]} />
              <Bar dataKey="fnr" fill="#e53e3e" name="False Negative %" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-box full-width">
        <h3>Accuracy Trend by {selectedSegment.replace(/_/g, " ")} (30 days)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#edf0f4" />
            <XAxis dataKey="date" fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
            <YAxis domain={[50, 100]} fontSize={12} stroke="#dde1e7" tick={{ fill: "#8896a6" }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            {segValues.map((val, i) => (
              <Line
                key={val}
                type="monotone"
                dataKey={val}
                stroke={COLORS[i % COLORS.length]}
                strokeWidth={2}
                dot={false}
                name={val}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {barData.length > 0 && (
        <div className="data-table-wrap">
          <h3>Detailed Breakdown</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Segment</th>
                <th>Accuracy</th>
                <th>Error Rate</th>
                <th>FPR</th>
                <th>FNR</th>
                <th>Predictions</th>
              </tr>
            </thead>
            <tbody>
              {barData.map((row) => (
                <tr key={row.segment}>
                  <td>{row.segment}</td>
                  <td>{row.accuracy}%</td>
                  <td>{row.error_rate}%</td>
                  <td>{row.fpr}%</td>
                  <td>{row.fnr}%</td>
                  <td>{row.count?.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
