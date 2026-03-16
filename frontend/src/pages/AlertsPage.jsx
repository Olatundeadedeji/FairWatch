import { useEffect, useState } from "react";
import { api } from "../api";

const SEVERITY_COLORS = {
  critical: "#e53e3e",
  high: "#dd6b20",
  medium: "#d69e2e",
  low: "#2b6cb0",
};

const STATUS_LABELS = {
  active: "Active",
  acknowledged: "Acknowledged",
  resolved: "Resolved",
};

/**
 * Alerts management page with filtering, acknowledgment, and resolution.
 *
 * Displays a filterable list of alerts with expandable detail panels.
 * Users can acknowledge or resolve alerts and attach notes.
 *
 * @returns {JSX.Element} The alerts page.
 */
export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState({ status: "", severity: "" });
  const [expandedId, setExpandedId] = useState(null);
  const [noteText, setNoteText] = useState("");

  const loadAlerts = () => {
    api.getAlerts(filter).then(setAlerts);
  };

  useEffect(() => {
    loadAlerts();
  }, [filter]);

  const handleAction = async (alertId, status) => {
    await api.updateAlert(alertId, { status, notes: noteText || undefined });
    setNoteText("");
    setExpandedId(null);
    loadAlerts();
  };

  const activeCount = alerts.filter((a) => a.status === "active").length;
  const criticalCount = alerts.filter((a) => a.severity === "critical" && a.status === "active").length;

  return (
    <div>
      <div className="page-header">
        <h2>Alerts & Incidents</h2>
        <div className="header-controls">
          <select
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
          <select
            value={filter.severity}
            onChange={(e) => setFilter({ ...filter, severity: e.target.value })}
          >
            <option value="">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div className="alert-summary-bar">
        <span className="alert-stat">
          <strong>{activeCount}</strong> active alerts
        </span>
        {criticalCount > 0 && (
          <span className="alert-stat critical">
            <strong>{criticalCount}</strong> critical
          </span>
        )}
      </div>

      <div className="alert-list">
        {alerts.map((alert) => (
          <div key={alert.id} className={`alert-card alert-${alert.status}`}>
            <div className="alert-header" onClick={() => setExpandedId(expandedId === alert.id ? null : alert.id)}>
              <div className="alert-left">
                <span
                  className="severity-badge"
                  style={{ background: SEVERITY_COLORS[alert.severity] }}
                >
                  {alert.severity}
                </span>
                <span className="alert-metric">{alert.metric_name}</span>
                <span className="alert-value">
                  {alert.actual_value.toFixed(3)} (threshold: {alert.threshold.toFixed(3)})
                </span>
              </div>
              <div className="alert-right">
                <span className={`status-badge status-${alert.status}`}>
                  {STATUS_LABELS[alert.status]}
                </span>
                <span className="alert-time">
                  {new Date(alert.created_at).toLocaleString()}
                </span>
              </div>
            </div>

            {expandedId === alert.id && (
              <div className="alert-detail">
                <p className="alert-message">{alert.message}</p>

                {alert.acknowledged_by && (
                  <p className="alert-meta">
                    Acknowledged by <strong>{alert.acknowledged_by}</strong> on{" "}
                    {new Date(alert.acknowledged_at).toLocaleString()}
                  </p>
                )}
                {alert.notes && (
                  <div className="alert-notes">
                    <strong>Notes:</strong> {alert.notes}
                  </div>
                )}

                {alert.status !== "resolved" && (
                  <div className="alert-actions">
                    <textarea
                      placeholder="Add a note..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      rows={2}
                    />
                    <div className="action-buttons">
                      {alert.status === "active" && (
                        <button
                          className="btn btn-warn"
                          onClick={() => handleAction(alert.id, "acknowledged")}
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        className="btn btn-success"
                        onClick={() => handleAction(alert.id, "resolved")}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {alerts.length === 0 && (
          <p className="empty-state">No alerts match the current filters.</p>
        )}
      </div>
    </div>
  );
}
