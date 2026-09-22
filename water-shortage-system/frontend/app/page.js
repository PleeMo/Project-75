"use client";

import { useEffect, useMemo, useState } from "react";

const API = "http://127.0.0.1:5000";

/* ============================================================
   WATERGUARD CONFIGURATION
============================================================ */

const APP_NAME = "WaterGuard";

const APP_VERSION = "1.0.0";

const APP_DESCRIPTION =
  "Water Shortage Early-Warning and Decision Support System";

/* ============================================================
   INITIAL FORM DATA
============================================================ */

const initial = {
  water_level_m3: 1450,
  inflow_m3: 720,
  consumption_m3: 910,
  rainfall_mm: 0,
  temperature_c: 25.1,
  humidity_pct: 58,
  dry_days: 7,
  level_change_3d_m3: -180,
  level_change_7d_m3: -310,
  inflow_change_3d_m3: -95,
  demand_change_7d_pct: 6.4,
  previous_shortage: 0,
};
const features = [
  "water_level_m3",
  "inflow_m3",
  "consumption_m3",
  "rainfall_mm",
  "temperature_c",
  "humidity_pct",
  "dry_days",
  "level_change_3d_m3",
  "level_change_7d_m3",
  "inflow_change_3d_m3",
  "demand_change_7d_pct",
  "previous_shortage",
];

/* ============================================================
   INPUT FIELDS
============================================================ */

const fields = [
  ["water_level_m3", "Water level (m³)"],
  ["inflow_m3", "Inflow (m³/day)"],
  ["consumption_m3", "Consumption (m³/day)"],
  ["rainfall_mm", "Rainfall (mm)"],
  ["temperature_c", "Temperature (°C)"],
  ["humidity_pct", "Humidity (%)"],
  ["dry_days", "Dry days"],
  ["level_change_3d_m3", "Level change — 3d (m³)"],
  ["level_change_7d_m3", "Level change — 7d (m³)"],
  ["inflow_change_3d_m3", "Inflow change — 3d (m³)"],
  ["demand_change_7d_pct", "Demand change — 7d (%)"],
];

/* ============================================================
   NAVIGATION
============================================================ */

const navigationItems = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: "⌂",
    description: "System overview",
  },
  {
    key: "monitor",
    label: "Live Monitoring",
    icon: "◉",
    description: "Current conditions",
  },
  {
    key: "prediction",
    label: "AI Prediction",
    icon: "✦",
    description: "Shortage forecasting",
  },
  {
    key: "analytics",
    label: "Analytics",
    icon: "▥",
    description: "Water analytics",
  },
  {
    key: "performance",
    label: "Model Performance",
    icon: "◈",
    description: "ML evaluation",
  },
  {
    key: "history",
    label: "Prediction History",
    icon: "◫",
    description: "Previous predictions",
  },
  {
    key: "alerts",
    label: "Alerts Center",
    icon: "!",
    description: "Risk notifications",
  },
  {
    key: "reports",
    label: "Reports",
    icon: "▤",
    description: "System reports",
  },
  {
    key: "system",
    label: "System",
    icon: "⚙",
    description: "System information",
  },
];

/* ============================================================
   RISK HELPERS
============================================================ */

function tone(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "ready";
  }

  const number = Number(value);

  if (number < 30) return "low";

  if (number < 60) return "moderate";

  if (number < 80) return "high";

  return "critical";
}

function riskLabel(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "READY";
  }

  const number = Number(value);

  if (number < 30) return "LOW";

  if (number < 60) return "MODERATE";

  if (number < 80) return "HIGH";

  return "CRITICAL";
}

function riskDescription(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "No prediction available yet.";
  }

  const number = Number(value);

  if (number < 30) {
    return "The model indicates a relatively low shortage probability.";
  }

  if (number < 60) {
    return "The model indicates moderate shortage risk.";
  }

  if (number < 80) {
    return "The model indicates elevated shortage risk.";
  }

  return "The model indicates critical shortage risk.";
}

function statusClass(status) {
  if (!status) return "ready";

  return String(status).toLowerCase();
}

/* ============================================================
   GENERAL HELPERS
============================================================ */

function formatNumber(value, decimals = 0) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "—";
  }

  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatPercent(value, decimals = 1) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "—";
  }

  return `${Number(value).toFixed(decimals)}%`;
}

function formatDate(dateString) {
  if (!dateString) {
    return "—";
  }

  try {
    return new Date(dateString).toLocaleString();
  } catch {
    return dateString;
  }
}

function formatShortDate(dateString) {
  if (!dateString) {
    return "—";
  }

  try {
    return new Date(dateString).toLocaleDateString();
  } catch {
    return dateString;
  }
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

/* ============================================================
   RISK CARD
============================================================ */

function RiskCard({
  title,
  value,
  status,
  subtitle = "shortage probability",
}) {
  const t = tone(value);

  const displayStatus =
    status || riskLabel(value);

  return (
    <div className={`risk-card ${t}`}>
      <div className="risk-top">
        <span>{title}</span>

        <span className="risk-dot"></span>
      </div>

      <strong>
        {value == null
          ? "—"
          : `${Number(value).toFixed(2)}%`}
      </strong>

      <div className="risk-bottom">
        <b>{displayStatus}</b>

        {value != null && (
          <span>{subtitle}</span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   STORAGE BARS
============================================================ */

function StorageBars({
  values = [72, 69, 66, 63, 59, 56, 52],
  labels = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
  ],
}) {
  return (
    <div className="storage-chart">
      {values.map((value, index) => {
        const safeValue = Math.max(
          0,
          Math.min(100, safeNumber(value))
        );

        return (
          <div
            className="chart-column"
            key={`${labels[index]}-${index}`}
          >
            <div className="chart-value">
              {Math.round(safeValue)}%
            </div>

            <div className="bar-track">
              <div
                className="chart-bar"
                style={{
                  height: `${safeValue}%`,
                }}
              ></div>
            </div>

            <span>
              {labels[index]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   SIGNAL COMPONENT
============================================================ */

function Signal({
  label,
  value,
  type = "normal",
  description = "",
}) {
  return (
    <div className={`signal ${type}`}>
      <div className="signal-indicator"></div>

      <div>
        <span>{label}</span>

        <strong>{value}</strong>

        {description && (
          <small>{description}</small>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   STAT CARD
============================================================ */

function StatCard({
  label,
  value,
  description,
  icon = "◆",
  type = "normal",
}) {
  return (
    <div className={`stat ${type}`}>
      <div className="stat-icon">
        {icon}
      </div>

      <small>{label}</small>

      <strong>{value}</strong>

      {description && (
        <span>{description}</span>
      )}
    </div>
  );
}

/* ============================================================
   SECTION HEADING
============================================================ */

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}) {
  return (
    <div className="panel-heading">
      <div>
        {eyebrow && (
          <small>{eyebrow}</small>
        )}

        <h3>{title}</h3>

        {description && (
          <p className="muted">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="heading-action">
          {action}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   EMPTY STATE
============================================================ */

function EmptyState({
  title,
  description,
  action,
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        ◫
      </div>

      <h3>{title}</h3>

      <p>{description}</p>

      {action}
    </div>
  );
}

/* ============================================================
   LOADING STATE
============================================================ */

function LoadingState({
  text = "Loading...",
}) {
  return (
    <div className="loading-state">
      <div className="spinner"></div>

      <span>{text}</span>
    </div>
  );
}

/* ============================================================
   ERROR BOX
============================================================ */

function ErrorBox({
  message,
  onRetry,
}) {
  if (!message) {
    return null;
  }

  return (
    <div className="error-box">
      <div>
        <strong>
          Something went wrong
        </strong>

        <p>{message}</p>
      </div>

      {onRetry && (
        <button
          className="secondary"
          onClick={onRetry}
        >
          Retry
        </button>
      )}
    </div>
  );
}

/* ============================================================
   STATUS BADGE
============================================================ */

function StatusBadge({
  status,
}) {
  const className =
    statusClass(status);

  return (
    <span
      className={`status-badge ${className}`}
    >
      {status || "READY"}
    </span>
  );
}

/* ============================================================
   MINI METRIC
============================================================ */

function MiniMetric({
  label,
  value,
  change,
  type = "normal",
}) {
  return (
    <div
      className={`mini-metric ${type}`}
    >
      <span>{label}</span>

      <strong>{value}</strong>

      {change && (
        <small>{change}</small>
      )}
    </div>
  );
}

/* ============================================================
   PROGRESS BAR
============================================================ */

function ProgressBar({
  value,
  label,
  showValue = true,
}) {
  const safeValue = Math.max(
    0,
    Math.min(100, safeNumber(value))
  );

  return (
    <div className="progress-wrapper">
      <div className="progress-label">
        <span>{label}</span>

        {showValue && (
          <strong>
            {safeValue.toFixed(0)}%
          </strong>
        )}
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            width: `${safeValue}%`,
          }}
        ></div>
      </div>
    </div>
  );
}

/* ============================================================
   RISK METER
============================================================ */

function RiskMeter({
  value,
  label,
}) {
  const safeValue = Math.max(
    0,
    Math.min(100, safeNumber(value))
  );

  return (
    <div className="risk-meter">
      <div className="risk-meter-head">
        <span>{label}</span>

        <strong>
          {safeValue.toFixed(1)}%
        </strong>
      </div>

      <div className="risk-meter-track">
        <div
          className={`risk-meter-fill ${tone(
            safeValue
          )}`}
          style={{
            width: `${safeValue}%`,
          }}
        ></div>
      </div>

      <div className="risk-meter-scale">
        <span>LOW</span>
        <span>MODERATE</span>
        <span>HIGH</span>
        <span>CRITICAL</span>
      </div>
    </div>
  );
}

/* ============================================================
   SIMPLE TREND LINE
============================================================ */

function TrendLine({
  values = [],
  labels = [],
}) {
  if (!values.length) {
    return (
      <EmptyState
        title="No trend data"
        description="Prediction history will appear here after predictions are generated."
      />
    );
  }

  const width = 720;

  const height = 240;

  const padding = 35;

  const min = Math.min(...values);

  const max = Math.max(...values);

  const range =
    max - min === 0
      ? 1
      : max - min;

  const points = values.map(
    (value, index) => {
      const x =
        padding +
        (index /
          Math.max(values.length - 1, 1)) *
          (width - padding * 2);

      const y =
        height -
        padding -
        ((value - min) / range) *
          (height - padding * 2);

      return `${x},${y}`;
    }
  );

  return (
    <div className="trend-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-svg"
        role="img"
        aria-label="Risk trend chart"
      >
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          className="chart-axis"
        />

        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          className="chart-axis"
        />

        <polyline
          points={points.join(" ")}
          fill="none"
          className="trend-line"
        />

        {values.map(
          (value, index) => {
            const x =
              padding +
              (index /
                Math.max(
                  values.length - 1,
                  1
                )) *
                (width -
                  padding * 2);

            const y =
              height -
              padding -
              ((value - min) /
                range) *
                (height -
                  padding * 2);

            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="4"
                className="trend-point"
              />
            );
          }
        )}
      </svg>

      {labels.length > 0 && (
        <div className="trend-labels">
          {labels.map(
            (label, index) => (
              <span key={index}>
                {label}
              </span>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   DISTRIBUTION BAR
============================================================ */

function DistributionBar({
  label,
  count,
  total,
  type,
}) {
  const percentage =
    total > 0
      ? (count / total) * 100
      : 0;

  return (
    <div className="distribution-row">
      <div className="distribution-head">
        <span>
          <i
            className={`distribution-dot ${type}`}
          ></i>

          {label}
        </span>

        <strong>
          {count}
        </strong>
      </div>

      <div className="distribution-track">
        <div
          className={`distribution-fill ${type}`}
          style={{
            width: `${percentage}%`,
          }}
        ></div>
      </div>

      <small>
        {percentage.toFixed(1)}%
      </small>
    </div>
  );
}

/* ============================================================
   INPUT FIELD
============================================================ */

function InputField({
  field,
  value,
  update,
}) {
  const [key, label] = field;

  return (
    <label className="input-field">
      <span>{label}</span>

      <input
        type="number"
        step="any"
        value={
          value === undefined ||
          value === null
            ? ""
            : value
        }
        onChange={(event) =>
          update(
            key,
            event.target.value
          )
        }
      />
    </label>
  );
}

/* ============================================================
   RESULT SUMMARY
============================================================ */

function ResultSummary({
  result,
}) {
  if (!result) {
    return (
      <EmptyState
        title="No prediction yet"
        description="Enter the current water-system conditions and run the AI model."
      />
    );
  }

  return (
    <div className="result-summary">
      <RiskCard
        title="24-hour forecast"
        value={result.risk_24h}
        status={result.status_24h}
      />

      <RiskCard
        title="48-hour forecast"
        value={result.risk_48h}
        status={result.status_48h}
      />

      <div className="prediction-result-meta">
        <div>
          <span>Prediction ID</span>

          <strong>
            #{result.prediction_id ?? "—"}
          </strong>
        </div>

        <div>
          <span>24h classification</span>

          <StatusBadge
            status={result.status_24h}
          />
        </div>

        <div>
          <span>48h classification</span>

          <StatusBadge
            status={result.status_48h}
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   RECOMMENDATION PANEL
============================================================ */

function RecommendationPanel({
  recommendation,
}) {
  return (
    <div
      className={`recommendation ${recommendation.type}`}
    >
      <div className="recommendation-icon">
        {recommendation.type ===
        "critical"
          ? "!"
          : recommendation.type ===
            "high"
          ? "▲"
          : recommendation.type ===
            "moderate"
          ? "◆"
          : "✓"}
      </div>

      <div>
        <small>
          DECISION SUPPORT
        </small>

        <h3>
          {recommendation.title}
        </h3>

        <p>
          {recommendation.text}
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   HOME COMPONENT
============================================================ */

export default function Home() {
  const [page, setPage] =
    useState("dashboard");
  const [health, setHealth] =
   useState(null);  

  const [form, setForm] =
    useState(initial);
  const [sidebarOpen, setSidebarOpen] =
   useState(false);  

  const [result, setResult] =
    useState(null);

  const [online, setOnline] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [
    performance,
    setPerformance,
  ] = useState(null);

  const [
    performanceLoading,
    setPerformanceLoading,
  ] = useState(false);

  const [
    predictionHistory,
    setPredictionHistory,
  ] = useState([]);

  const [
    historyLoading,
    setHistoryLoading,
  ] = useState(false);

  const [
    historyError,
    setHistoryError,
  ] = useState("");

  const [
    historySearch,
    setHistorySearch,
  ] = useState("");

  const [
    historyRiskFilter,
    setHistoryRiskFilter,
  ] = useState("ALL");

  const [
    historyLimit,
    setHistoryLimit,
  ] = useState(100);

  const [
    scenario,
    setScenario,
  ] = useState({
    water_level_m3:
      initial.water_level_m3,

    inflow_m3:
      initial.inflow_m3,

    consumption_m3:
      initial.consumption_m3,

    dry_days:
      initial.dry_days,
  });

  const [
    scenarioResult,
    setScenarioResult,
  ] = useState(null);

  const [
    reportGenerating,
    setReportGenerating,
  ] = useState(false);
  const checkHealth = async () => {
  try {
    const response = await fetch(
      `${API}/api/health`
    );

    const data = await response.json();

    setHealth(data);

    setOnline(
      response.ok &&
      data.status === "online"
    );

    return data;
  } catch (error) {
    console.error(
      "Health check failed:",
      error
    );

    setHealth(null);
    setOnline(false);

    return null;
  }
};

  /* ==========================================================
     API HEALTH
  ========================================================== */

  useEffect(() => {
    let mounted = true;

    const checkAPI = async () => {
      try {
        const response =
          await fetch(
            `${API}/api/health`
          );

        if (mounted) {
          setOnline(
            response.ok
          );
        }
      } catch {
        if (mounted) {
          setOnline(false);
        }
      }
    };

    checkAPI();

    const interval =
      setInterval(
        checkAPI,
        8000
      );

    return () => {
      mounted = false;

      clearInterval(
        interval
      );
    };
  }, []);

  /* ==========================================================
     LOAD MODEL PERFORMANCE
  ========================================================== */

  useEffect(() => {
    const loadPerformance =
      async () => {
        setPerformanceLoading(
          true
        );

        try {
          const response =
            await fetch(
              `${API}/api/model-performance`
            );

          const data =
            await response
              .json()
              .catch(
                () => ({})
              );

          if (!response.ok) {
            throw new Error(
              data.error ||
                "Could not load model performance"
            );
          }

          setPerformance(
            data
          );
        } catch (err) {
          console.error(
            "Model performance error:",
            err
          );
        } finally {
          setPerformanceLoading(
            false
          );
        }
      };

    loadPerformance();
  }, []);

  /* ==========================================================
     LOAD PREDICTION HISTORY
  ========================================================== */

  async function loadPredictionHistory(
    customLimit = historyLimit
  ) {
    setHistoryLoading(
      true
    );

    setHistoryError("");

    try {
      const response =
        await fetch(
          `${API}/api/predictions?limit=${customLimit}`
        );

      const data =
        await response
          .json()
          .catch(
            () => ({})
          );

      if (!response.ok) {
        throw new Error(
          data.error ||
            `Could not load history (${response.status})`
        );
      }

      setPredictionHistory(
        Array.isArray(
          data.predictions
        )
          ? data.predictions
          : []
      );
    } catch (err) {
      console.error(
        "Prediction history error:",
        err
      );

      setHistoryError(
        err.message ||
          "Could not load prediction history."
      );
    } finally {
      setHistoryLoading(
        false
      );
    }
  }

  /* ==========================================================
     LOAD HISTORY WHEN PAGE OPENS
  ========================================================== */

  useEffect(() => {
    if (
      page === "history" ||
      page === "analytics" ||
      page === "alerts" ||
      page === "reports"
    ) {
      loadPredictionHistory();
    }
  }, [page]);

  /* ==========================================================
     CLEAR HISTORY
  ========================================================== */

  async function clearPredictionHistory() {
    const confirmed =
      window.confirm(
        "Are you sure you want to clear all prediction history?"
      );

    if (!confirmed) {
      return;
    }

    setHistoryError("");

    try {
      const response =
        await fetch(
          `${API}/api/predictions`,
          {
            method: "DELETE",
          }
        );

      const data =
        await response
          .json()
          .catch(
            () => ({})
          );

      if (!response.ok) {
        throw new Error(
          data.error ||
            `Could not clear history (${response.status})`
        );
      }

      setPredictionHistory(
        []
      );

      setResult(null);
    } catch (err) {
      console.error(
        "Clear history error:",
        err
      );

      setHistoryError(
        err.message ||
          "Could not clear prediction history."
      );
    }
  }

  /* ==========================================================
     UPDATE FORM
  ========================================================== */

  const update = (
    key,
    value
  ) => {
    setForm(
      (current) => ({
        ...current,

        [key]: Number(
          value
        ),
      })
    );
  };

  /* ==========================================================
     PREDICT
  ========================================================== */

  async function predict(
    event
  ) {
    event?.preventDefault();

    setLoading(true);

    setError("");

    try {
      const response =
        await fetch(
          `${API}/api/predict`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify(
              form
            ),
          }
        );

      const data =
        await response
          .json()
          .catch(
            () => ({})
          );

      if (!response.ok) {
        throw new Error(
          data.error ||
            `API error ${response.status}`
        );
      }

      setResult(
        data
      );

      setOnline(
        true
      );

      await loadPredictionHistory();
    } catch (err) {
      console.error(
        err
      );

      setError(
        err.message ||
          "Prediction failed"
      );
    } finally {
      setLoading(
        false
      );
    }
  }

  /* ==========================================================
     STORAGE CALCULATION
  ========================================================== */

  const storage = Math.min(
    100,
    Math.max(
      0,
      (form.water_level_m3 /
        2800) *
        100
    )
  );

  /* ==========================================================
     SUPPLY / DEMAND BALANCE
  ========================================================== */

  const balance =
    form.inflow_m3 -
    form.consumption_m3;

  /* ==========================================================
     STORAGE SIGNAL
  ========================================================== */

  const storageSignal =
    storage < 30
      ? "critical"
      : storage < 50
      ? "warning"
      : "normal";

  /* ==========================================================
     BALANCE SIGNAL
  ========================================================== */

  const balanceSignal =
    balance < 0
      ? "critical"
      : balance < 100
      ? "warning"
      : "normal";

  /* ==========================================================
     DRY PERIOD SIGNAL
  ========================================================== */

  const drySignal =
    form.dry_days >= 10
      ? "critical"
      : form.dry_days >= 7
      ? "warning"
      : "normal";

  /* ==========================================================
     DEMAND SIGNAL
  ========================================================== */

  const demandSignal =
    form.demand_change_7d_pct >=
    10
      ? "critical"
      : form.demand_change_7d_pct >=
        5
      ? "warning"
      : "normal";

  /* ==========================================================
     RECOMMENDATION
  ========================================================== */

  const getRecommendation =
    () => {
      if (!result) {
        return {
          title:
            "Run an AI forecast",

          text:
            "Generate a prediction to receive an intelligent water-management recommendation.",

          type: "info",
        };
      }

      if (
        result.status_24h ===
        "CRITICAL"
      ) {
        return {
          title:
            "Urgent response recommended",

          text:
            "The model indicates a critical shortage probability within 24 hours. Review available supply, demand and contingency measures.",

          type: "critical",
        };
      }

      if (
        result.status_24h ===
        "HIGH"
      ) {
        return {
          title:
            "Increase monitoring",

          text:
            "Shortage risk is elevated. Closely monitor storage levels, inflow and consumption.",

          type: "high",
        };
      }

      if (
        result.status_24h ===
        "MODERATE"
      ) {
        return {
          title:
            "Maintain active monitoring",

          text:
            "Conditions show moderate risk. Continue monitoring the main supply and demand indicators.",

          type: "moderate",
        };
      }

      return {
        title:
          "Conditions currently stable",

        text:
          "The model indicates a relatively low shortage probability. Continue normal monitoring.",

        type: "low",
      };
    };

  const recommendation =
    getRecommendation();

  /* ==========================================================
     HISTORY FILTERING
  ========================================================== */

  const filteredHistory =
    useMemo(() => {
      let records = [
        ...predictionHistory,
      ];

      if (
        historyRiskFilter !==
        "ALL"
      ) {
        records =
          records.filter(
            (record) =>
              record.status_24h ===
              historyRiskFilter
          );
      }

      if (
        historySearch.trim()
      ) {
        const search =
          historySearch
            .trim()
            .toLowerCase();

        records =
          records.filter(
            (record) =>
              String(
                record.id ?? ""
              )
                .toLowerCase()
                .includes(search) ||
              String(
                record.status_24h ??
                  ""
              )
                .toLowerCase()
                .includes(search) ||
              String(
                record.status_48h ??
                  ""
              )
                .toLowerCase()
                .includes(search)
          );
      }

      return records;
    }, [
      predictionHistory,
      historyRiskFilter,
      historySearch,
    ]);

  /* ==========================================================
     HISTORY STATISTICS
  ========================================================== */

  const historyStats =
    useMemo(() => {
      const total =
        predictionHistory.length;

      const low =
        predictionHistory.filter(
          (item) =>
            item.status_24h ===
            "LOW"
        ).length;

      const moderate =
        predictionHistory.filter(
          (item) =>
            item.status_24h ===
            "MODERATE"
        ).length;

      const high =
        predictionHistory.filter(
          (item) =>
            item.status_24h ===
            "HIGH"
        ).length;

      const critical =
        predictionHistory.filter(
          (item) =>
            item.status_24h ===
            "CRITICAL"
        ).length;

      const risks =
        predictionHistory
          .map(
            (item) =>
              Number(
                item.risk_24h
              )
          )
          .filter(
            Number.isFinite
          );

      const averageRisk =
        risks.length
          ? risks.reduce(
              (sum, value) =>
                sum + value,
              0
            ) / risks.length
          : 0;

      const maximumRisk =
        risks.length
          ? Math.max(
              ...risks
            )
          : 0;

      const minimumRisk =
        risks.length
          ? Math.min(
              ...risks
            )
          : 0;

      return {
        total,
        low,
        moderate,
        high,
        critical,
        averageRisk,
        maximumRisk,
        minimumRisk,
      };
    }, [
      predictionHistory,
    ]);

  /* ==========================================================
     HISTORY TREND
  ========================================================== */

  const historyTrend =
    useMemo(() => {
      const records =
        [...predictionHistory]
          .reverse()
          .slice(-12);

      const values =
        records.map(
          (record) =>
            Number(
              record.risk_24h
            ) || 0
        );

      const labels =
        records.map(
          (record) =>
            record.id
              ? `#${record.id}`
              : "—"
        );

      return {
        values,
        labels,
      };
    }, [
      predictionHistory,
    ]);

  /* ==========================================================
     ALERTS
  ========================================================== */

  const alerts =
    useMemo(() => {
      const generated = [];

      if (
        storage < 30
      ) {
        generated.push({
          id: "storage-critical",
          level: "CRITICAL",
          title:
            "Low storage level",
          message:
            `Estimated storage is ${storage.toFixed(
              0
            )}% of reference capacity.`,
          source:
            "Current system conditions",
        });
      } else if (
        storage < 50
      ) {
        generated.push({
          id: "storage-warning",
          level: "HIGH",
          title:
            "Storage level declining",
          message:
            `Estimated storage is ${storage.toFixed(
              0
            )}% of reference capacity.`,
          source:
            "Current system conditions",
        });
      }

      if (
        balance < 0
      ) {
        generated.push({
          id: "negative-balance",
          level: "HIGH",
          title:
            "Demand exceeds inflow",
          message:
            `Current daily balance is ${balance.toLocaleString()} m³.`,
          source:
            "Supply and demand indicators",
        });
      }

      if (
        form.dry_days >= 10
      ) {
        generated.push({
          id: "dry-period",
          level: "HIGH",
          title:
            "Extended dry period",
          message:
            `${form.dry_days} consecutive dry days are currently recorded.`,
          source:
            "Environmental indicators",
        });
      }

      if (
        form.demand_change_7d_pct >=
        10
      ) {
        generated.push({
          id: "demand-increase",
          level: "MODERATE",
          title:
            "Demand increasing",
          message:
            `Seven-day demand change is ${form.demand_change_7d_pct}%.`,
          source:
            "Demand trend",
        });
      }

      if (
        result?.status_24h ===
        "CRITICAL"
      ) {
        generated.push({
          id: "prediction-critical",
          level: "CRITICAL",
          title:
            "Critical 24-hour forecast",
          message:
            `The AI model estimates ${formatPercent(
              result.risk_24h,
              2
            )} shortage probability over the next 24 hours.`,
          source:
            "AI prediction",
        });
      }

      if (
        result?.status_24h ===
        "HIGH"
      ) {
        generated.push({
          id: "prediction-high",
          level: "HIGH",
          title:
            "High 24-hour forecast",
          message:
            `The AI model estimates ${formatPercent(
              result.risk_24h,
              2
            )} shortage probability over the next 24 hours.`,
          source:
            "AI prediction",
        });
      }

      return generated;
    }, [
      storage,
      balance,
      form.dry_days,
      form.demand_change_7d_pct,
      result,
    ]);

  /* ==========================================================
     SCENARIO SIMULATOR
  ========================================================== */

  function runScenario() {
    const scenarioBalance =
      safeNumber(
        scenario.inflow_m3
      ) -
      safeNumber(
        scenario.consumption_m3
      );

    const storagePercentage =
      Math.min(
        100,
        Math.max(
          0,
          (safeNumber(
            scenario.water_level_m3
          ) /
            2800) *
            100
        )
      );

    let estimatedRisk =
      20;

    if (
      storagePercentage < 30
    ) {
      estimatedRisk += 35;
    } else if (
      storagePercentage < 50
    ) {
      estimatedRisk += 20;
    }

    if (
      scenarioBalance < 0
    ) {
      estimatedRisk += 25;
    } else if (
      scenarioBalance < 100
    ) {
      estimatedRisk += 10;
    }

    if (
      safeNumber(
        scenario.dry_days
      ) >= 10
    ) {
      estimatedRisk += 20;
    } else if (
      safeNumber(
        scenario.dry_days
      ) >= 7
    ) {
      estimatedRisk += 10;
    }

    estimatedRisk =
      Math.min(
        99,
        Math.max(
          1,
          estimatedRisk
        )
      );

    setScenarioResult({
      storage:
        storagePercentage,

      balance:
        scenarioBalance,

      risk:
        estimatedRisk,

      status:
        riskLabel(
          estimatedRisk
        ),
    });
  }

  /* ==========================================================
     CSV EXPORT
  ========================================================== */

  function exportHistoryCSV() {
    if (
      predictionHistory.length ===
      0
    ) {
      window.alert(
        "There is no prediction history to export."
      );

      return;
    }

    const headers = [
      "ID",
      "Created At",
      "Water Level",
      "Inflow",
      "Consumption",
      "Rainfall",
      "Temperature",
      "Humidity",
      "Dry Days",
      "24h Risk",
      "24h Status",
      "48h Risk",
      "48h Status",
    ];

    const rows =
      predictionHistory.map(
        (record) => [
          record.id,
          record.created_at,
          record.water_level_m3,
          record.inflow_m3,
          record.consumption_m3,
          record.rainfall_mm,
          record.temperature_c,
          record.humidity_pct,
          record.dry_days,
          record.risk_24h,
          record.status_24h,
          record.risk_48h,
          record.status_48h,
        ]
      );

    const csv = [
      headers,
      ...rows,
    ]
      .map(
        (row) =>
          row
            .map(
              (value) =>
                `"${String(
                  value ?? ""
                ).replace(
                  /"/g,
                  '""'
                )}"`
            )
            .join(",")
      )
      .join("\n");

    const blob =
      new Blob(
        [csv],
        {
          type:
            "text/csv;charset=utf-8;",
        }
      );

    const url =
      URL.createObjectURL(
        blob
      );

    const link =
      document.createElement(
        "a"
      );

    link.href = url;

    link.download =
      "waterguard-prediction-history.csv";

    document.body.appendChild(
      link
    );

    link.click();

    document.body.removeChild(
      link
    );

    URL.revokeObjectURL(
      url
    );
  }

  /* ==========================================================
     PRINT REPORT
  ========================================================== */

  function printReport() {
    window.print();
  }

  /* ==========================================================
     DASHBOARD PAGE
  ========================================================== */

  function DashboardPage() {
    return (
      <>
        <section className="hero">
          <div>
            <small>
              EARLY WARNING CENTER
            </small>

            <h2>
              Know the risk before
              water becomes scarce.
            </h2>

            <p>
              WaterGuard combines
              supply, demand and
              environmental indicators
              to estimate water-shortage
              risk before it becomes a
              crisis.
            </p>
          </div>

          <button
            onClick={() =>
              setPage(
                "prediction"
              )
            }
          >
            Run AI prediction →
          </button>
        </section>

        <section className="stats">
          <StatCard
            label="Current storage"
            value={`${formatNumber(
              form.water_level_m3
            )} m³`}
            description={`${storage.toFixed(
              0
            )}% estimated capacity`}
            icon="▣"
          />

          <StatCard
            label="Daily inflow"
            value={`${formatNumber(
              form.inflow_m3
            )} m³`}
            description="Current supply"
            icon="↓"
          />

          <StatCard
            label="Daily consumption"
            value={`${formatNumber(
              form.consumption_m3
            )} m³`}
            description={`${balance >= 0 ? "+" : ""}${formatNumber(
              balance
            )} m³ balance`}
            icon="↑"
            type={
              balance < 0
                ? "danger"
                : "normal"
            }
          />

          <StatCard
            label="Dry period"
            value={`${form.dry_days} days`}
            description={
              form.dry_days >= 7
                ? "Elevated condition"
                : "Normal"
            }
            icon="☀"
            type={
              form.dry_days >= 10
                ? "danger"
                : "normal"
            }
          />
        </section>

        <section className="dashboard-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="AI FORECAST"
              title="Shortage probability"
              description="Predictions generated by the trained machine-learning models."
              action={
                <span className="live-badge">
                  AI MODEL
                </span>
              }
            />

            <div className="risks">
              <RiskCard
                title="Next 24 hours"
                value={
                  result?.risk_24h
                }
                status={
                  result?.status_24h
                }
              />

              <RiskCard
                title="Next 48 hours"
                value={
                  result?.risk_48h
                }
                status={
                  result?.status_48h
                }
              />
            </div>

            <button
              className="primary"
              onClick={predict}
              disabled={
                loading
              }
            >
              {loading
                ? "Analyzing conditions..."
                : "Analyze current conditions"}
            </button>

            {error && (
              <ErrorBox
                message={error}
              />
            )}
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="STORAGE TREND"
              title="Reference movement"
              description="Current prototype storage visualization."
            />

            <StorageBars />

            <p className="muted">
              The chart is a prototype
              visualization. Actual
              historical storage data
              should be connected when
              operational data becomes
              available.
            </p>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="DECISION SUPPORT"
            title="Key warning signals"
            description="Indicators that can contribute to water-shortage risk."
          />

          <div className="signals">
            <Signal
              label="Storage level"
              value={`${storage.toFixed(
                0
              )}%`}
              type={
                storageSignal
              }
              description="Estimated reference capacity"
            />

            <Signal
              label="Supply / demand"
              value={`${balance >= 0 ? "+" : ""}${formatNumber(
                balance
              )} m³`}
              type={
                balanceSignal
              }
              description="Daily inflow minus consumption"
            />

            <Signal
              label="Dry period"
              value={`${form.dry_days} days`}
              type={
                drySignal
              }
              description="Consecutive dry days"
            />

            <Signal
              label="Demand trend"
              value={`${form.demand_change_7d_pct}%`}
              type={
                demandSignal
              }
              description="Seven-day demand change"
            />
          </div>
        </section>

        <RecommendationPanel
          recommendation={
            recommendation
          }
        />

        <section className="panel">
          <SectionHeading
            eyebrow="RECENT ACTIVITY"
            title="Latest prediction"
            description="Most recent result available in this session."
            action={
              <button
                className="secondary"
                onClick={() =>
                  setPage(
                    "history"
                  )
                }
              >
                View history
              </button>
            }
          />

          {result ? (
            <div className="activity-grid">
              <MiniMetric
                label="Prediction ID"
                value={`#${
                  result.prediction_id ??
                  "—"
                }`}
              />

              <MiniMetric
                label="24-hour risk"
                value={formatPercent(
                  result.risk_24h,
                  2
                )}
              />

              <MiniMetric
                label="48-hour risk"
                value={formatPercent(
                  result.risk_48h,
                  2
                )}
              />

              <MiniMetric
                label="Saved"
                value={
                  result.saved
                    ? "Yes"
                    : "No"
                }
              />
            </div>
          ) : (
            <EmptyState
              title="No prediction generated"
              description="Run the AI prediction to populate the dashboard with a current forecast."
              action={
                <button
                  className="primary"
                  onClick={() =>
                    setPage(
                      "prediction"
                    )
                  }
                >
                  Open prediction
                </button>
              }
            />
          )}
        </section>
      </>
    );
  }

  /* ==========================================================
     MONITOR PAGE
  ========================================================== */

  function MonitorPage() {
    return (
      <>
        <section className="monitor-overview">
          <div className="monitor-card large">
            <div className="monitor-card-head">
              <div>
                <small>
                  STORAGE
                </small>

                <h3>
                  Current water level
                </h3>
              </div>

              <span className="monitor-icon">
                ▣
              </span>
            </div>

            <strong>
              {formatNumber(
                form.water_level_m3
              )}{" "}
              m³
            </strong>

            <ProgressBar
              value={storage}
              label="Estimated capacity"
            />

            <p className="muted">
              Reference capacity:
              {" "}
              2,800 m³
            </p>
          </div>

          <div className="monitor-card">
            <small>
              DAILY BALANCE
            </small>

            <h3>
              {balance >= 0
                ? "+"
                : ""}
              {formatNumber(
                balance
              )}{" "}
              m³
            </h3>

            <StatusBadge
              status={
                balance < 0
                  ? "HIGH"
                  : "LOW"
              }
            />

            <p>
              Difference between
              current inflow and
              consumption.
            </p>
          </div>

          <div className="monitor-card">
            <small>
              DRY PERIOD
            </small>

            <h3>
              {form.dry_days} days
            </h3>

            <StatusBadge
              status={
                form.dry_days >=
                10
                  ? "HIGH"
                  : form.dry_days >=
                    7
                  ? "MODERATE"
                  : "LOW"
              }
            />

            <p>
              Current consecutive
              dry-day indicator.
            </p>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="CURRENT INPUTS"
            title="Monitoring indicators"
            description="Values currently supplied to the prediction model."
          />

          <div className="monitor-grid">
            {fields.map(
              ([key, label]) => (
                <div
                  className="monitor-input"
                  key={key}
                >
                  <span>
                    {label}
                  </span>

                  <strong>
                    {formatNumber(
                      form[key],
                      key.includes(
                        "temperature"
                      )
                        ? 1
                        : 1
                    )}
                  </strong>
                </div>
              )
            )}
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="ENVIRONMENT"
            title="Environmental conditions"
          />

          <div className="environment-grid">
            <MiniMetric
              label="Rainfall"
              value={`${formatNumber(
                form.rainfall_mm,
                1
              )} mm`}
            />

            <MiniMetric
              label="Temperature"
              value={`${formatNumber(
                form.temperature_c,
                1
              )} °C`}
            />

            <MiniMetric
              label="Humidity"
              value={`${formatNumber(
                form.humidity_pct,
                1
              )}%`}
            />

            <MiniMetric
              label="Dry days"
              value={`${formatNumber(
                form.dry_days
              )}`}
            />
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="MONITORING NOTE"
            title="How to interpret this page"
          />

          <div className="info-list">
            <div>
              <strong>
                Storage
              </strong>

              <p>
                Indicates the estimated
                current amount of stored
                water relative to the
                prototype reference
                capacity.
              </p>
            </div>

            <div>
              <strong>
                Inflow
              </strong>

              <p>
                Represents water entering
                the monitored supply
                system per day.
              </p>
            </div>

            <div>
              <strong>
                Consumption
              </strong>

              <p>
                Represents estimated
                daily water demand.
              </p>
            </div>

            <div>
              <strong>
                Environmental indicators
              </strong>

              <p>
                Rainfall, temperature,
                humidity and dry-day
                conditions provide
                additional information
                for the ML model.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }

  /* ==========================================================
     PREDICTION PAGE
  ========================================================== */

  function PredictionPage() {
    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              MACHINE LEARNING
            </small>

            <h2>
              Predict water-shortage
              risk before it happens.
            </h2>

            <p>
              Enter the latest system
              conditions. WaterGuard
              sends the data to the Flask
              prediction API and returns
              separate 24-hour and
              48-hour risk estimates.
            </p>
          </div>

          <div className="hero-status">
            <span
              className={
                online
                  ? "status-on"
                  : "status-off"
              }
            ></span>

            {online
              ? "Prediction API connected"
              : "Prediction API offline"}
          </div>
        </section>

        <form
          className="prediction-layout"
          onSubmit={predict}
        >
          <section className="panel">
            <SectionHeading
              eyebrow="MODEL INPUTS"
              title="Current water-system conditions"
              description="All values below are sent to the trained models."
            />

            <div className="input-grid">
              {fields.map(
                (field) => (
                  <InputField
                    key={field[0]}
                    field={field}
                    value={
                      form[field[0]]
                    }
                    update={
                      update
                    }
                  />
                )
              )}

              <label className="input-field">
                <span>
                  Previous shortage
                </span>

                <select
                  value={
                    form.previous_shortage
                  }
                  onChange={(
                    event
                  ) =>
                    update(
                      "previous_shortage",
                      event.target
                        .value
                    )
                  }
                >
                  <option value="0">
                    No previous shortage
                  </option>

                  <option value="1">
                    Previous shortage recorded
                  </option>
                </select>
              </label>
            </div>

            <div className="form-actions">
              <button
                className="primary"
                type="submit"
                disabled={
                  loading ||
                  !online
                }
              >
                {loading
                  ? "Running prediction..."
                  : "Run AI prediction"}
              </button>

              <button
                className="secondary"
                type="button"
                onClick={() =>
                  setForm(
                    initial
                  )
                }
              >
                Reset values
              </button>
            </div>

            {error && (
              <ErrorBox
                message={error}
              />
            )}
          </section>

          <section className="panel prediction-output">
            <SectionHeading
              eyebrow="MODEL OUTPUT"
              title="Forecast results"
              description="Probability estimates returned by the Flask API."
            />

            <ResultSummary
              result={result}
            />

            {result && (
              <>
                <div className="risk-meters">
                  <RiskMeter
                    label="24-hour shortage probability"
                    value={
                      result.risk_24h
                    }
                  />

                  <RiskMeter
                    label="48-hour shortage probability"
                    value={
                      result.risk_48h
                    }
                  />
                </div>

                <RecommendationPanel
                  recommendation={
                    recommendation
                  }
                />
              </>
            )}
          </section>
        </form>

        <section className="panel">
          <SectionHeading
            eyebrow="METHODOLOGY"
            title="How WaterGuard makes the forecast"
          />

          <div className="methodology-grid">
            <div className="method-step">
              <span>01</span>

              <h3>
                Collect indicators
              </h3>

              <p>
                Water level, inflow,
                consumption, rainfall,
                temperature, humidity and
                historical trend indicators
                are supplied to the model.
              </p>
            </div>

            <div className="method-step">
              <span>02</span>

              <h3>
                Prepare features
              </h3>

              <p>
                The Flask backend converts
                the incoming values into the
                feature structure expected by
                the trained model.
              </p>
            </div>

            <div className="method-step">
              <span>03</span>

              <h3>
                Generate forecasts
              </h3>

              <p>
                Separate trained models
                estimate shortage probability
                for the next 24 and 48 hours.
              </p>
            </div>

            <div className="method-step">
              <span>04</span>

              <h3>
                Support decisions
              </h3>

              <p>
                WaterGuard converts the
                probability into LOW,
                MODERATE, HIGH or CRITICAL
                risk levels.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }
  /* ============================================================
   ANALYTICS PAGE
============================================================ */

  function AnalyticsPage() {
    const total =
      historyStats.total;

    const averageRisk =
      historyStats.averageRisk;

    const latest =
      predictionHistory.length > 0
        ? predictionHistory[0]
        : null;

    const highest =
      predictionHistory.length > 0
        ? [...predictionHistory].sort(
            (a, b) =>
              Number(b.risk_24h || 0) -
              Number(a.risk_24h || 0)
          )[0]
        : null;

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              WATER SYSTEM ANALYTICS
            </small>

            <h2>
              Understand the patterns
              behind the predictions.
            </h2>

            <p>
              WaterGuard uses the prediction
              history stored by the backend
              to summarize risk levels,
              trends and system conditions.
            </p>
          </div>

          <button
            className="secondary"
            onClick={() =>
              loadPredictionHistory()
            }
          >
            Refresh analytics
          </button>
        </section>

        <section className="stats">
          <StatCard
            label="Predictions analyzed"
            value={total}
            description="Stored prediction records"
            icon="◫"
          />

          <StatCard
            label="Average 24h risk"
            value={formatPercent(
              averageRisk,
              1
            )}
            description="Across available predictions"
            icon="◈"
          />

          <StatCard
            label="Highest recorded risk"
            value={formatPercent(
              historyStats.maximumRisk,
              1
            )}
            description="24-hour model output"
            icon="▲"
            type={
              historyStats.maximumRisk >= 80
                ? "danger"
                : "normal"
            }
          />

          <StatCard
            label="Lowest recorded risk"
            value={formatPercent(
              historyStats.minimumRisk,
              1
            )}
            description="24-hour model output"
            icon="▼"
          />
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="RISK TREND"
              title="24-hour prediction trend"
              description="Risk values from the most recent stored predictions."
            />

            {historyTrend.values.length > 0 ? (
              <TrendLine
                values={
                  historyTrend.values
                }
                labels={
                  historyTrend.labels
                }
              />
            ) : (
              <EmptyState
                title="No prediction trend available"
                description="Generate predictions first so WaterGuard can build a historical risk trend."
                action={
                  <button
                    className="primary"
                    onClick={() =>
                      setPage(
                        "prediction"
                      )
                    }
                  >
                    Generate prediction
                  </button>
                }
              />
            )}
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="RISK DISTRIBUTION"
              title="24-hour classifications"
              description="Distribution of stored model classifications."
            />

            <div className="distribution">
              <DistributionBar
                label="Low"
                count={
                  historyStats.low
                }
                total={total}
                type="low"
              />

              <DistributionBar
                label="Moderate"
                count={
                  historyStats.moderate
                }
                total={total}
                type="moderate"
              />

              <DistributionBar
                label="High"
                count={
                  historyStats.high
                }
                total={total}
                type="high"
              />

              <DistributionBar
                label="Critical"
                count={
                  historyStats.critical
                }
                total={total}
                type="critical"
              />
            </div>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="CURRENT CONDITIONS"
            title="Water-system indicators"
            description="Current values used by the prediction interface."
          />

          <div className="analytics-indicators">
            <div className="analytics-indicator">
              <div className="indicator-icon">
                ▣
              </div>

              <div>
                <span>
                  Storage
                </span>

                <strong>
                  {storage.toFixed(1)}%
                </strong>

                <small>
                  of reference capacity
                </small>
              </div>
            </div>

            <div className="analytics-indicator">
              <div className="indicator-icon">
                ↓
              </div>

              <div>
                <span>
                  Inflow
                </span>

                <strong>
                  {formatNumber(
                    form.inflow_m3
                  )}{" "}
                  m³
                </strong>

                <small>
                  per day
                </small>
              </div>
            </div>

            <div className="analytics-indicator">
              <div className="indicator-icon">
                ↑
              </div>

              <div>
                <span>
                  Consumption
                </span>

                <strong>
                  {formatNumber(
                    form.consumption_m3
                  )}{" "}
                  m³
                </strong>

                <small>
                  per day
                </small>
              </div>
            </div>

            <div className="analytics-indicator">
              <div className="indicator-icon">
                ☀
              </div>

              <div>
                <span>
                  Dry days
                </span>

                <strong>
                  {form.dry_days}
                </strong>

                <small>
                  consecutive days
                </small>
              </div>
            </div>
          </div>
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="LATEST RESULT"
              title="Most recent prediction"
            />

            {latest ? (
              <div className="latest-result">
                <div className="latest-result-main">
                  <span>
                    Prediction #{latest.id}
                  </span>

                  <strong>
                    {formatPercent(
                      latest.risk_24h,
                      2
                    )}
                  </strong>

                  <StatusBadge
                    status={
                      latest.status_24h
                    }
                  />
                </div>

                <div className="latest-result-details">
                  <div>
                    <span>
                      Created
                    </span>

                    <strong>
                      {formatDate(
                        latest.created_at
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      48-hour risk
                    </span>

                    <strong>
                      {formatPercent(
                        latest.risk_48h,
                        2
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      Water level
                    </span>

                    <strong>
                      {formatNumber(
                        latest.water_level_m3
                      )}{" "}
                      m³
                    </strong>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No latest prediction"
                description="There are currently no saved predictions."
              />
            )}
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="HIGHEST RISK"
              title="Highest recorded 24h result"
            />

            {highest ? (
              <div className="highest-risk">
                <div className="highest-risk-number">
                  {formatPercent(
                    highest.risk_24h,
                    2
                  )}
                </div>

                <StatusBadge
                  status={
                    highest.status_24h
                  }
                />

                <p>
                  Prediction #
                  {highest.id} recorded
                  the highest 24-hour risk
                  currently available in
                  the history.
                </p>

                <small>
                  {formatDate(
                    highest.created_at
                  )}
                </small>
              </div>
            ) : (
              <EmptyState
                title="No risk records"
                description="Prediction history is required before risk analytics can be calculated."
              />
            )}
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="ANALYTICAL INTERPRETATION"
            title="What the dashboard is measuring"
          />

          <div className="interpretation-grid">
            <div>
              <span className="number">
                01
              </span>

              <h3>
                Risk probability
              </h3>

              <p>
                The model returns a
                probability estimate that
                is converted into a risk
                classification.
              </p>
            </div>

            <div>
              <span className="number">
                02
              </span>

              <h3>
                Risk distribution
              </h3>

              <p>
                Stored predictions are
                grouped into LOW, MODERATE,
                HIGH and CRITICAL
                classifications.
              </p>
            </div>

            <div>
              <span className="number">
                03
              </span>

              <h3>
                Historical trend
              </h3>

              <p>
                The trend view provides a
                visual summary of how model
                risk values have changed
                across saved predictions.
              </p>
            </div>

            <div>
              <span className="number">
                04
              </span>

              <h3>
                Decision support
              </h3>

              <p>
                Analytics help a water
                manager identify changing
                conditions that deserve
                additional attention.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }

/* ============================================================
   MODEL PERFORMANCE PAGE
============================================================ */

  function PerformancePage() {
    const model24 =
      performance?.model_24h;

    const model48 =
      performance?.model_48h;

    const getMetric =
      (
        model,
        metric
      ) => {
        if (
          !model ||
          model[metric] ===
            undefined
        ) {
          return "—";
        }

        return Number(
          model[metric]
        ).toFixed(3);
      };

    const getAccuracy =
      (model) => {
        if (
          !model ||
          model.accuracy ===
            undefined
        ) {
          return "—";
        }

        return `${(
          Number(
            model.accuracy
          ) * 100
        ).toFixed(1)}%`;
      };

    const getMatrix =
      (model) => {
        if (
          !model ||
          !Array.isArray(
            model.confusion_matrix
          )
        ) {
          return [
            [0, 0],
            [0, 0],
          ];
        }

        return model.confusion_matrix;
      };

    const matrix24 =
      getMatrix(model24);

    const matrix48 =
      getMatrix(model48);

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              MACHINE LEARNING EVALUATION
            </small>

            <h2>
              Model performance and
              validation.
            </h2>

            <p>
              This section displays the
              evaluation metrics saved by
              the training pipeline for
              the 24-hour and 48-hour
              models.
            </p>
          </div>

          <button
            className="secondary"
            onClick={async () => {
              setPerformanceLoading(
                true
              );

              try {
                const response =
                  await fetch(
                    `${API}/api/model-performance`
                  );

                const data =
                  await response
                    .json()
                    .catch(
                      () => ({})
                    );

                if (
                  response.ok
                ) {
                  setPerformance(
                    data
                  );
                }
              } catch (
                err
              ) {
                console.error(
                  err
                );
              } finally {
                setPerformanceLoading(
                  false
                );
              }
            }}
          >
            Refresh metrics
          </button>
        </section>

        {performanceLoading ? (
          <LoadingState
            text="Loading model performance..."
          />
        ) : (
          <>
            <section className="stats">
              <StatCard
                label="24h accuracy"
                value={getAccuracy(
                  model24
                )}
                description="Unseen test-set evaluation"
                icon="24"
              />

              <StatCard
                label="24h F1 score"
                value={getMetric(
                  model24,
                  "f1_score"
                )}
                description="Balance of precision and recall"
                icon="F1"
              />

              <StatCard
                label="48h accuracy"
                value={getAccuracy(
                  model48
                )}
                description="Unseen test-set evaluation"
                icon="48"
              />

              <StatCard
                label="48h F1 score"
                value={getMetric(
                  model48,
                  "f1_score"
                )}
                description="Balance of precision and recall"
                icon="F1"
              />
            </section>

            <section className="analytics-grid">
              <div className="panel">
                <SectionHeading
                  eyebrow="24-HOUR MODEL"
                  title={
                    model24?.model ||
                    "Logistic Regression"
                  }
                  description="Evaluation metrics for the next-24-hour shortage model."
                />

                <div className="metric-table">
                  <div>
                    <span>
                      Accuracy
                    </span>

                    <strong>
                      {getAccuracy(
                        model24
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      Precision
                    </span>

                    <strong>
                      {getMetric(
                        model24,
                        "precision"
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      Recall
                    </span>

                    <strong>
                      {getMetric(
                        model24,
                        "recall"
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      F1 score
                    </span>

                    <strong>
                      {getMetric(
                        model24,
                        "f1_score"
                      )}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="panel">
                <SectionHeading
                  eyebrow="48-HOUR MODEL"
                  title={
                    model48?.model ||
                    "Logistic Regression"
                  }
                  description="Evaluation metrics for the next-48-hour shortage model."
                />

                <div className="metric-table">
                  <div>
                    <span>
                      Accuracy
                    </span>

                    <strong>
                      {getAccuracy(
                        model48
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      Precision
                    </span>

                    <strong>
                      {getMetric(
                        model48,
                        "precision"
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      Recall
                    </span>

                    <strong>
                      {getMetric(
                        model48,
                        "recall"
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      F1 score
                    </span>

                    <strong>
                      {getMetric(
                        model48,
                        "f1_score"
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="analytics-grid">
              <div className="panel">
                <SectionHeading
                  eyebrow="CONFUSION MATRIX"
                  title="24-hour model"
                  description="Actual classes compared with predicted classes."
                />

                <div className="confusion-wrapper">
                  <div className="confusion-axis top">
                    <span></span>
                    <span>
                      Predicted 0
                    </span>
                    <span>
                      Predicted 1
                    </span>
                  </div>

                  <div className="confusion-row">
                    <strong>
                      Actual 0
                    </strong>

                    <div className="confusion-cell">
                      {
                        matrix24[0]?.[0] ??
                        0
                      }
                    </div>

                    <div className="confusion-cell">
                      {
                        matrix24[0]?.[1] ??
                        0
                      }
                    </div>
                  </div>

                  <div className="confusion-row">
                    <strong>
                      Actual 1
                    </strong>

                    <div className="confusion-cell">
                      {
                        matrix24[1]?.[0] ??
                        0
                      }
                    </div>

                    <div className="confusion-cell">
                      {
                        matrix24[1]?.[1] ??
                        0
                      }
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel">
                <SectionHeading
                  eyebrow="CONFUSION MATRIX"
                  title="48-hour model"
                  description="Actual classes compared with predicted classes."
                />

                <div className="confusion-wrapper">
                  <div className="confusion-axis top">
                    <span></span>
                    <span>
                      Predicted 0
                    </span>
                    <span>
                      Predicted 1
                    </span>
                  </div>

                  <div className="confusion-row">
                    <strong>
                      Actual 0
                    </strong>

                    <div className="confusion-cell">
                      {
                        matrix48[0]?.[0] ??
                        0
                      }
                    </div>

                    <div className="confusion-cell">
                      {
                        matrix48[0]?.[1] ??
                        0
                      }
                    </div>
                  </div>

                  <div className="confusion-row">
                    <strong>
                      Actual 1
                    </strong>

                    <div className="confusion-cell">
                      {
                        matrix48[1]?.[0] ??
                        0
                      }
                    </div>

                    <div className="confusion-cell">
                      {
                        matrix48[1]?.[1] ??
                        0
                      }
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="panel">
              <SectionHeading
                eyebrow="EVALUATION NOTES"
                title="Understanding the metrics"
              />

              <div className="metric-explanations">
                <div>
                  <strong>
                    Accuracy
                  </strong>

                  <p>
                    The proportion of
                    predictions that were
                    classified correctly
                    across the evaluation
                    dataset.
                  </p>
                </div>

                <div>
                  <strong>
                    Precision
                  </strong>

                  <p>
                    Indicates how often
                    positive shortage
                    predictions corresponded
                    to actual positive
                    cases.
                  </p>
                </div>

                <div>
                  <strong>
                    Recall
                  </strong>

                  <p>
                    Indicates how many of
                    the actual positive cases
                    were identified by the
                    model.
                  </p>
                </div>

                <div>
                  <strong>
                    F1 score
                  </strong>

                  <p>
                    Provides a combined
                    measure of precision and
                    recall.
                  </p>
                </div>
              </div>
            </section>

            <section className="panel">
              <SectionHeading
                eyebrow="TRAINING INFORMATION"
                title="Evaluation configuration"
              />

              <div className="info-grid">
                <div>
                  <span>
                    Evaluation method
                  </span>

                  <strong>
                    {performance?.evaluation_method ||
                      "Unseen test set"}
                  </strong>
                </div>

                <div>
                  <span>
                    Test size
                  </span>

                  <strong>
                    {performance?.test_size
                      ? `${Number(
                          performance.test_size
                        ) * 100}%`
                      : "20%"}
                  </strong>
                </div>

                <div>
                  <span>
                    Random state
                  </span>

                  <strong>
                    {performance?.random_state ??
                      42}
                  </strong>
                </div>

                <div>
                  <span>
                    Data type
                  </span>

                  <strong>
                    Synthetic prototype data
                  </strong>
                </div>
              </div>
            </section>
          </>
        )}
      </>
    );
  }

/* ============================================================
   PREDICTION HISTORY PAGE
============================================================ */

  function HistoryPage() {
    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              PREDICTION HISTORY
            </small>

            <h2>
              Review previous
              WaterGuard forecasts.
            </h2>

            <p>
              Every successful prediction
              is stored by the Flask backend
              in the local SQLite database.
              Use this page to review,
              filter and export previous
              forecasts.
            </p>
          </div>

          <div className="history-actions">
            <button
              className="secondary"
              onClick={() =>
                loadPredictionHistory()
              }
              disabled={
                historyLoading
              }
            >
              {historyLoading
                ? "Refreshing..."
                : "Refresh"}
            </button>

            <button
              className="secondary"
              onClick={
                exportHistoryCSV
              }
              disabled={
                predictionHistory.length ===
                0
              }
            >
              Export CSV
            </button>

            <button
              className="danger-button"
              onClick={
                clearPredictionHistory
              }
              disabled={
                predictionHistory.length ===
                0
              }
            >
              Clear history
            </button>
          </div>
        </section>

        {historyError && (
          <ErrorBox
            message={
              historyError
            }
            onRetry={() =>
              loadPredictionHistory()
            }
          />
        )}

        <section className="stats">
          <StatCard
            label="Total predictions"
            value={
              historyStats.total
            }
            description="Saved records"
            icon="◫"
          />

          <StatCard
            label="Low risk"
            value={
              historyStats.low
            }
            description="24-hour classifications"
            icon="✓"
          />

          <StatCard
            label="Moderate / higher"
            value={
              historyStats.moderate +
              historyStats.high +
              historyStats.critical
            }
            description="24-hour classifications"
            icon="◆"
          />

          <StatCard
            label="Average risk"
            value={formatPercent(
              historyStats.averageRisk,
              1
            )}
            description="Across stored results"
            icon="◈"
          />
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="HISTORY FILTERS"
            title="Search and filter predictions"
            description="Use the controls below to narrow the displayed records."
          />

          <div className="history-filters">
            <label>
              <span>
                Search
              </span>

              <input
                type="search"
                placeholder="Search ID or status..."
                value={
                  historySearch
                }
                onChange={(event) =>
                  setHistorySearch(
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              <span>
                24-hour risk
              </span>

              <select
                value={
                  historyRiskFilter
                }
                onChange={(event) =>
                  setHistoryRiskFilter(
                    event.target.value
                  )
                }
              >
                <option value="ALL">
                  All classifications
                </option>

                <option value="LOW">
                  Low
                </option>

                <option value="MODERATE">
                  Moderate
                </option>

                <option value="HIGH">
                  High
                </option>

                <option value="CRITICAL">
                  Critical
                </option>
              </select>
            </label>

            <label>
              <span>
                Records
              </span>

              <select
                value={
                  historyLimit
                }
                onChange={async (
                  event
                ) => {
                  const limit =
                    Number(
                      event.target
                        .value
                    );

                  setHistoryLimit(
                    limit
                  );

                  await loadPredictionHistory(
                    limit
                  );
                }}
              >
                <option value="25">
                  25
                </option>

                <option value="50">
                  50
                </option>

                <option value="100">
                  100
                </option>

                <option value="200">
                  200
                </option>
              </select>
            </label>
          </div>
        </section>

        <section className="panel history-panel">
          <SectionHeading
            eyebrow="STORED RECORDS"
            title={`Showing ${filteredHistory.length} prediction${
              filteredHistory.length ===
              1
                ? ""
                : "s"
            }`}
          />

          {historyLoading ? (
            <LoadingState
              text="Loading prediction history..."
            />
          ) : filteredHistory.length ===
            0 ? (
            <EmptyState
              title="No matching predictions"
              description={
                predictionHistory.length ===
                0
                  ? "Run an AI prediction to create your first history record."
                  : "Try changing the search text or risk filter."
              }
              action={
                predictionHistory.length ===
                0 ? (
                  <button
                    className="primary"
                    onClick={() =>
                      setPage(
                        "prediction"
                      )
                    }
                  >
                    Create prediction
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>
                      ID
                    </th>

                    <th>
                      Date
                    </th>

                    <th>
                      Water level
                    </th>

                    <th>
                      Inflow
                    </th>

                    <th>
                      Consumption
                    </th>

                    <th>
                      24h risk
                    </th>

                    <th>
                      24h status
                    </th>

                    <th>
                      48h risk
                    </th>

                    <th>
                      48h status
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map(
                    (record) => (
                      <tr
                        key={
                          record.id
                        }
                      >
                        <td>
                          <strong>
                            #
                            {
                              record.id
                            }
                          </strong>
                        </td>

                        <td>
                          {formatDate(
                            record.created_at
                          )}
                        </td>

                        <td>
                          {formatNumber(
                            record.water_level_m3
                          )}{" "}
                          m³
                        </td>

                        <td>
                          {formatNumber(
                            record.inflow_m3
                          )}{" "}
                          m³
                        </td>

                        <td>
                          {formatNumber(
                            record.consumption_m3
                          )}{" "}
                          m³
                        </td>

                        <td>
                          <strong>
                            {formatPercent(
                              record.risk_24h,
                              2
                            )}
                          </strong>
                        </td>

                        <td>
                          <StatusBadge
                            status={
                              record.status_24h
                            }
                          />
                        </td>

                        <td>
                          <strong>
                            {formatPercent(
                              record.risk_48h,
                              2
                            )}
                          </strong>
                        </td>

                        <td>
                          <StatusBadge
                            status={
                              record.status_48h
                            }
                          />
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="HISTORY TREND"
              title="Recent 24-hour risk"
              description="Latest stored risk values in chronological order."
            />

            <TrendLine
              values={
                historyTrend.values
              }
              labels={
                historyTrend.labels
              }
            />
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="RISK DISTRIBUTION"
              title="Prediction classification summary"
            />

            <div className="distribution">
              <DistributionBar
                label="Low"
                count={
                  historyStats.low
                }
                total={
                  historyStats.total
                }
                type="low"
              />

              <DistributionBar
                label="Moderate"
                count={
                  historyStats.moderate
                }
                total={
                  historyStats.total
                }
                type="moderate"
              />

              <DistributionBar
                label="High"
                count={
                  historyStats.high
                }
                total={
                  historyStats.total
                }
                type="high"
              />

              <DistributionBar
                label="Critical"
                count={
                  historyStats.critical
                }
                total={
                  historyStats.total
                }
                type="critical"
              />
            </div>
          </div>
        </section>
      </>
    );
  }
  /* ============================================================
   ALERTS CENTER PAGE
============================================================ */

  function AlertsPage() {
    const criticalAlerts =
      alerts.filter(
        (alert) =>
          alert.level ===
          "CRITICAL"
      );

    const highAlerts =
      alerts.filter(
        (alert) =>
          alert.level === "HIGH"
      );

    const moderateAlerts =
      alerts.filter(
        (alert) =>
          alert.level ===
          "MODERATE"
      );

    const lowAlerts =
      alerts.filter(
        (alert) =>
          alert.level === "LOW"
      );

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              ALERTS CENTER
            </small>

            <h2>
              Monitor conditions that
              deserve attention.
            </h2>

            <p>
              WaterGuard converts model
              results and system indicators
              into easy-to-understand
              monitoring alerts.
            </p>
          </div>

          <button
            className="secondary"
            onClick={() =>
              loadPredictionHistory()
            }
          >
            Refresh alerts
          </button>
        </section>

        <section className="stats">
          <StatCard
            label="Total alerts"
            value={
              alerts.length
            }
            description="Current monitoring signals"
            icon="!"
          />

          <StatCard
            label="Critical"
            value={
              criticalAlerts.length
            }
            description="Immediate attention signals"
            icon="!"
            type="danger"
          />

          <StatCard
            label="High"
            value={
              highAlerts.length
            }
            description="Elevated risk signals"
            icon="▲"
          />

          <StatCard
            label="Moderate"
            value={
              moderateAlerts.length
            }
            description="Conditions to monitor"
            icon="◆"
          />
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="ACTIVE ALERTS"
            title="Current system alerts"
            description="Alerts are generated from the current dashboard inputs and latest model results."
          />

          {alerts.length ===
          0 ? (
            <EmptyState
              title="No active alerts"
              description="The current system conditions do not produce any dashboard alerts."
            />
          ) : (
            <div className="alerts-list">
              {alerts.map(
                (alert, index) => (
                  <div
                    className={`alert-card ${String(
                      alert.level
                    ).toLowerCase()}`}
                    key={`${alert.level}-${index}`}
                  >
                    <div className="alert-icon">
                      {alert.level ===
                      "CRITICAL"
                        ? "!"
                        : alert.level ===
                          "HIGH"
                        ? "▲"
                        : alert.level ===
                          "MODERATE"
                        ? "◆"
                        : "✓"}
                    </div>

                    <div className="alert-content">
                      <div className="alert-heading">
                        <strong>
                          {
                            alert.title
                          }
                        </strong>

                        <span
                          className={`alert-level ${String(
                            alert.level
                          ).toLowerCase()}`}
                        >
                          {
                            alert.level
                          }
                        </span>
                      </div>

                      <p>
                        {
                          alert.message
                        }
                      </p>

                      {alert.value !==
                        undefined && (
                        <small>
                          Current value:{" "}
                          <strong>
                            {
                              alert.value
                            }
                          </strong>
                        </small>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="ALERT LOGIC"
              title="How alerts are generated"
            />

            <div className="logic-list">
              <div>
                <span>
                  01
                </span>

                <div>
                  <strong>
                    Storage level
                  </strong>

                  <p>
                    Lower storage can
                    indicate reduced
                    available water
                    reserves.
                  </p>
                </div>
              </div>

              <div>
                <span>
                  02
                </span>

                <div>
                  <strong>
                    Demand balance
                  </strong>

                  <p>
                    Consumption is
                    compared with incoming
                    water to identify
                    pressure on supply.
                  </p>
                </div>
              </div>

              <div>
                <span>
                  03
                </span>

                <div>
                  <strong>
                    Dry-period duration
                  </strong>

                  <p>
                    A longer sequence of
                    dry days can indicate
                    increased pressure on
                    the water system.
                  </p>
                </div>
              </div>

              <div>
                <span>
                  04
                </span>

                <div>
                  <strong>
                    Model prediction
                  </strong>

                  <p>
                    The machine-learning
                    model provides the main
                    24-hour and 48-hour
                    shortage-risk signals.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="STATUS"
              title="Alert summary"
            />

            <div className="alert-summary">
              <div className="alert-summary-item">
                <div className="summary-circle low">
                  {lowAlerts.length}
                </div>

                <div>
                  <strong>
                    Low
                  </strong>

                  <span>
                    Normal monitoring
                  </span>
                </div>
              </div>

              <div className="alert-summary-item">
                <div className="summary-circle moderate">
                  {
                    moderateAlerts.length
                  }
                </div>

                <div>
                  <strong>
                    Moderate
                  </strong>

                  <span>
                    Monitor conditions
                  </span>
                </div>
              </div>

              <div className="alert-summary-item">
                <div className="summary-circle high">
                  {highAlerts.length}
                </div>

                <div>
                  <strong>
                    High
                  </strong>

                  <span>
                    Increased attention
                  </span>
                </div>
              </div>

              <div className="alert-summary-item">
                <div className="summary-circle critical">
                  {
                    criticalAlerts.length
                  }
                </div>

                <div>
                  <strong>
                    Critical
                  </strong>

                  <span>
                    Immediate review
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }


/* ============================================================
   SCENARIO SIMULATOR PAGE
============================================================ */

  function ScenarioPage() {
    const scenarioRisk =
      scenarioResult?.risk ?? null;

    const scenarioStatus =
      scenarioResult?.status ??
      "LOW";

    const scenarioMessage =
      scenarioResult?.message ??
      "Adjust the scenario values and run the simulator.";

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              SCENARIO SIMULATOR
            </small>

            <h2>
              Explore possible water
              conditions.
            </h2>

            <p>
              Adjust selected system
              indicators to understand how
              changing conditions may affect
              the model inputs.
            </p>
          </div>

          <button
            className="secondary"
            onClick={() => {
              setScenario({
                water_level_m3:
                  form.water_level_m3,
                inflow_m3:
                  form.inflow_m3,
                consumption_m3:
                  form.consumption_m3,
                rainfall_mm:
                  form.rainfall_mm,
                dry_days:
                  form.dry_days,
              });

              setScenarioResult(
                null
              );
            }}
          >
            Reset to current values
          </button>
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="SCENARIO INPUTS"
              title="Change system conditions"
              description="These controls are for exploration. They do not modify your stored prediction history."
            />

            <div className="scenario-controls">
              <label>
                <span>
                  Water level
                </span>

                <input
                  type="number"
                  step="1"
                  value={
                    scenario.water_level_m3
                  }
                  onChange={(event) =>
                    setScenario({
                      ...scenario,
                      water_level_m3:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  }
                />

                <small>
                  m³
                </small>
              </label>

              <label>
                <span>
                  Inflow
                </span>

                <input
                  type="number"
                  step="1"
                  value={
                    scenario.inflow_m3
                  }
                  onChange={(event) =>
                    setScenario({
                      ...scenario,
                      inflow_m3:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  }
                />

                <small>
                  m³/day
                </small>
              </label>

              <label>
                <span>
                  Consumption
                </span>

                <input
                  type="number"
                  step="1"
                  value={
                    scenario.consumption_m3
                  }
                  onChange={(event) =>
                    setScenario({
                      ...scenario,
                      consumption_m3:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  }
                />

                <small>
                  m³/day
                </small>
              </label>

              <label>
                <span>
                  Rainfall
                </span>

                <input
                  type="number"
                  step="0.1"
                  value={
                    scenario.rainfall_mm
                  }
                  onChange={(event) =>
                    setScenario({
                      ...scenario,
                      rainfall_mm:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  }
                />

                <small>
                  mm
                </small>
              </label>

              <label>
                <span>
                  Dry days
                </span>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={
                    scenario.dry_days
                  }
                  onChange={(event) =>
                    setScenario({
                      ...scenario,
                      dry_days:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  }
                />

                <small>
                  days
                </small>
              </label>
            </div>

            <div className="scenario-actions">
              <button
                className="primary"
                onClick={() => {
                  const level =
                    safeNumber(
                      scenario.water_level_m3
                    );

                  const inflow =
                    safeNumber(
                      scenario.inflow_m3
                    );

                  const consumption =
                    safeNumber(
                      scenario.consumption_m3
                    );

                  const rainfall =
                    safeNumber(
                      scenario.rainfall_mm
                    );

                  const dry =
                    safeNumber(
                      scenario.dry_days
                    );

                  let risk =
                    20;

                  if (
                    level < 800
                  ) {
                    risk += 25;
                  } else if (
                    level < 1200
                  ) {
                    risk += 12;
                  }

                  if (
                    inflow <
                    consumption
                  ) {
                    risk += 20;
                  }

                  if (
                    inflow <
                    consumption *
                      0.8
                  ) {
                    risk += 10;
                  }

                  if (
                    rainfall < 5
                  ) {
                    risk += 8;
                  }

                  if (
                    dry >= 14
                  ) {
                    risk += 12;
                  } else if (
                    dry >= 7
                  ) {
                    risk += 6;
                  }

                  risk = Math.max(
                    0,
                    Math.min(
                      99,
                      risk
                    )
                  );

                  let status =
                    "LOW";

                  if (
                    risk >= 80
                  ) {
                    status =
                      "CRITICAL";
                  } else if (
                    risk >= 60
                  ) {
                    status =
                      "HIGH";
                  } else if (
                    risk >= 30
                  ) {
                    status =
                      "MODERATE";
                  }

                  let message =
                    "The scenario remains within a lower-risk range.";

                  if (
                    status ===
                    "MODERATE"
                  ) {
                    message =
                      "The scenario indicates conditions that should be monitored.";
                  }

                  if (
                    status ===
                    "HIGH"
                  ) {
                    message =
                      "The scenario contains several conditions associated with increased shortage pressure.";
                  }

                  if (
                    status ===
                    "CRITICAL"
                  ) {
                    message =
                      "The scenario contains multiple strong shortage-pressure indicators.";
                  }

                  setScenarioResult(
                    {
                      risk,
                      status,
                      message,
                    }
                  );
                }}
              >
                Run scenario
              </button>

              <button
                className="secondary"
                onClick={() =>
                  setScenarioResult(
                    null
                  )
                }
              >
                Clear result
              </button>
            </div>
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="SCENARIO RESULT"
              title="Estimated pressure level"
            />

            {scenarioResult ? (
              <div className="scenario-result">
                <RiskMeter
                  value={
                    scenarioRisk
                  }
                />

                <div className="scenario-result-status">
                  <StatusBadge
                    status={
                      scenarioStatus
                    }
                  />

                  <strong>
                    {formatPercent(
                      scenarioRisk,
                      1
                    )}
                  </strong>
                </div>

                <p>
                  {scenarioMessage}
                </p>
              </div>
            ) : (
              <EmptyState
                title="No scenario calculated"
                description="Change the values and select Run scenario to explore the resulting conditions."
              />
            )}
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="IMPORTANT"
            title="Scenario simulator vs. AI prediction"
          />

          <div className="comparison-note">
            <div>
              <strong>
                Scenario simulator
              </strong>

              <p>
                Provides an exploratory
                rule-based estimate using
                selected system indicators.
              </p>
            </div>

            <div>
              <strong>
                AI prediction
              </strong>

              <p>
                Uses the trained machine
                learning models and all
                configured model features.
              </p>
            </div>
          </div>

          <div className="notice">
            <strong>
              Prototype note:
            </strong>

            <span>
              Scenario results are intended
              for demonstration and
              decision-support exploration.
              They are not additional
              trained-model predictions.
            </span>
          </div>
        </section>
      </>
    );
  }


/* ============================================================
   REPORTS PAGE
============================================================ */

  function ReportsPage() {
    const reportDate =
      new Date();

    const latest =
      predictionHistory[0];

    const reportTitle =
      "WaterGuard Water Shortage Monitoring Report";

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              REPORTING CENTER
            </small>

            <h2>
              Generate a monitoring
              report from the dashboard.
            </h2>

            <p>
              Create a printable report
              containing the current system
              conditions, latest prediction,
              model information and
              historical summary.
            </p>
          </div>

          <div className="report-actions">
            <button
              className="primary"
              onClick={
                printReport
              }
            >
              Print report
            </button>

            <button
              className="secondary"
              onClick={
                exportHistoryCSV
              }
              disabled={
                predictionHistory.length ===
                0
              }
            >
              Export prediction CSV
            </button>
          </div>
        </section>

        <section
          className="report-preview"
          id="waterguard-report"
        >
          <div className="report-header">
            <div>
              <span className="report-brand">
                WATERGUARD
              </span>

              <h2>
                {reportTitle}
              </h2>

              <p>
                Early-warning dashboard
                for water shortage risk
                monitoring.
              </p>
            </div>

            <div className="report-meta">
              <span>
                Generated
              </span>

              <strong>
                {formatDate(
                  reportDate.toISOString()
                )}
              </strong>
            </div>
          </div>

          <div className="report-section">
            <h3>
              1. Current system
              conditions
            </h3>

            <div className="report-grid">
              <div>
                <span>
                  Water level
                </span>

                <strong>
                  {formatNumber(
                    form.water_level_m3
                  )}{" "}
                  m³
                </strong>
              </div>

              <div>
                <span>
                  Inflow
                </span>

                <strong>
                  {formatNumber(
                    form.inflow_m3
                  )}{" "}
                  m³/day
                </strong>
              </div>

              <div>
                <span>
                  Consumption
                </span>

                <strong>
                  {formatNumber(
                    form.consumption_m3
                  )}{" "}
                  m³/day
                </strong>
              </div>

              <div>
                <span>
                  Rainfall
                </span>

                <strong>
                  {formatNumber(
                    form.rainfall_mm
                  )}{" "}
                  mm
                </strong>
              </div>

              <div>
                <span>
                  Temperature
                </span>

                <strong>
                  {formatNumber(
                    form.temperature_c
                  )}{" "}
                  °C
                </strong>
              </div>

              <div>
                <span>
                  Humidity
                </span>

                <strong>
                  {formatNumber(
                    form.humidity_pct
                  )}%
                </strong>
              </div>

              <div>
                <span>
                  Dry days
                </span>

                <strong>
                  {formatNumber(
                    form.dry_days
                  )}
                </strong>
              </div>

              <div>
                <span>
                  Storage indicator
                </span>

                <strong>
                  {storage.toFixed(
                    1
                  )}
                  %
                </strong>
              </div>
            </div>
          </div>

          <div className="report-section">
            <h3>
              2. Latest model prediction
            </h3>

            {result ? (
              <div className="report-prediction">
                <div>
                  <span>
                    24-hour risk
                  </span>

                  <strong>
                    {formatPercent(
                      result.risk_24h,
                      2
                    )}
                  </strong>

                  <StatusBadge
                    status={
                      result.status_24h
                    }
                  />
                </div>

                <div>
                  <span>
                    48-hour risk
                  </span>

                  <strong>
                    {formatPercent(
                      result.risk_48h,
                      2
                    )}
                  </strong>

                  <StatusBadge
                    status={
                      result.status_48h
                    }
                  />
                </div>
              </div>
            ) : (
              <p className="report-empty">
                No new prediction is
                currently displayed.
              </p>
            )}
          </div>

          <div className="report-section">
            <h3>
              3. Prediction history
            </h3>

            <div className="report-grid">
              <div>
                <span>
                  Total predictions
                </span>

                <strong>
                  {
                    historyStats.total
                  }
                </strong>
              </div>

              <div>
                <span>
                  Average 24h risk
                </span>

                <strong>
                  {formatPercent(
                    historyStats.averageRisk,
                    1
                  )}
                </strong>
              </div>

              <div>
                <span>
                  Highest 24h risk
                </span>

                <strong>
                  {formatPercent(
                    historyStats.maximumRisk,
                    1
                  )}
                </strong>
              </div>

              <div>
                <span>
                  Lowest 24h risk
                </span>

                <strong>
                  {formatPercent(
                    historyStats.minimumRisk,
                    1
                  )}
                </strong>
              </div>
            </div>
          </div>

          <div className="report-section">
            <h3>
              4. Model information
            </h3>

            <div className="report-grid">
              <div>
                <span>
                  24-hour model
                </span>

                <strong>
                  {performance?.model_24h
                    ?.model ||
                    "Logistic Regression"}
                </strong>
              </div>

              <div>
                <span>
                  48-hour model
                </span>

                <strong>
                  {performance?.model_48h
                    ?.model ||
                    "Logistic Regression"}
                </strong>
              </div>

              <div>
                <span>
                  Data type
                </span>

                <strong>
                  Synthetic prototype
                </strong>
              </div>

              <div>
                <span>
                  Features
                </span>

                <strong>
                  {features.length}
                </strong>
              </div>
            </div>
          </div>

          <div className="report-section">
            <h3>
              5. Monitoring interpretation
            </h3>

            <p className="report-paragraph">
              WaterGuard is designed as an
              early-warning and decision-support
              prototype. The system combines
              water-system measurements,
              environmental indicators and
              historical shortage information
              to produce 24-hour and 48-hour
              shortage-risk predictions.
            </p>

            <p className="report-paragraph">
              Predictions should be interpreted
              together with operational
              information and verified against
              actual water-system conditions.
            </p>
          </div>

          <div className="report-footer">
            <span>
              WaterGuard — Water Shortage
              Early-Warning System
            </span>

            <span>
              Generated from the local
              monitoring dashboard
            </span>
          </div>
        </section>
      </>
    );
  }


/* ============================================================
   SYSTEM INFORMATION PAGE
============================================================ */

  function SystemPage() {
    const healthStatus =
      online
        ? "ONLINE"
        : "OFFLINE";

    const databaseStatus =
      health?.database_ready
        ? "READY"
        : "NOT READY";

    const modelsStatus =
      health?.models_loaded
        ? "LOADED"
        : "NOT LOADED";

    const performanceStatus =
      health?.performance_loaded
        ? "LOADED"
        : "NOT LOADED";

    return (
      <>
        <section className="hero compact">
          <div>
            <small>
              SYSTEM INFORMATION
            </small>

            <h2>
              WaterGuard system
              diagnostics.
            </h2>

            <p>
              Check the connection between
              the Next.js dashboard and the
              Flask prediction API.
            </p>
          </div>

          <button
            className="secondary"
            onClick={
              checkHealth
            }
          >
            Check system
          </button>
        </section>

        <section className="stats">
          <StatCard
            label="API status"
            value={
              healthStatus
            }
            description="Flask backend connection"
            icon="●"
            type={
              online
                ? "normal"
                : "danger"
            }
          />

          <StatCard
            label="Models"
            value={
              modelsStatus
            }
            description="Prediction model availability"
            icon="ML"
          />

          <StatCard
            label="Database"
            value={
              databaseStatus
            }
            description="Prediction history storage"
            icon="DB"
          />

          <StatCard
            label="Performance"
            value={
              performanceStatus
            }
            description="Saved model metrics"
            icon="PF"
          />
        </section>

        <section className="analytics-grid">
          <div className="panel">
            <SectionHeading
              eyebrow="BACKEND"
              title="API connection"
              description="Connection details for the local Flask service."
            />

            <div className="system-status-list">
              <div>
                <span>
                  API endpoint
                </span>

                <strong>
                  {API}
                </strong>
              </div>

              <div>
                <span>
                  Health endpoint
                </span>

                <strong>
                  /api/health
                </strong>
              </div>

              <div>
                <span>
                  Prediction endpoint
                </span>

                <strong>
                  POST /api/predict
                </strong>
              </div>

              <div>
                <span>
                  History endpoint
                </span>

                <strong>
                  GET /api/predictions
                </strong>
              </div>

              <div>
                <span>
                  Connection
                </span>

                <StatusBadge
                  status={
                    online
                      ? "ONLINE"
                      : "OFFLINE"
                  }
                />
              </div>
            </div>
          </div>

          <div className="panel">
            <SectionHeading
              eyebrow="MACHINE LEARNING"
              title="Model status"
              description="Availability of the prediction models."
            />

            <div className="system-status-list">
              <div>
                <span>
                  24-hour model
                </span>

                <StatusBadge
                  status={
                    health?.model_24h_loaded
                      ? "LOADED"
                      : "OFFLINE"
                  }
                />
              </div>

              <div>
                <span>
                  48-hour model
                </span>

                <StatusBadge
                  status={
                    health?.model_48h_loaded
                      ? "LOADED"
                      : "OFFLINE"
                  }
                />
              </div>

              <div>
                <span>
                  Feature metadata
                </span>

                <StatusBadge
                  status={
                    health?.features_loaded
                      ? "LOADED"
                      : "OFFLINE"
                  }
                />
              </div>

              <div>
                <span>
                  Performance metadata
                </span>

                <StatusBadge
                  status={
                    health?.performance_loaded
                      ? "LOADED"
                      : "OFFLINE"
                  }
                />
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="DATABASE"
            title="Prediction storage"
            description="Local SQLite storage used by the Flask backend."
          />

          <div className="system-grid">
            <div className="system-card">
              <span>
                Database
              </span>

              <strong>
                SQLite
              </strong>

              <small>
                Local application database
              </small>
            </div>

            <div className="system-card">
              <span>
                Table
              </span>

              <strong>
                predictions
              </strong>

              <small>
                Stores successful prediction
                records
              </small>
            </div>

            <div className="system-card">
              <span>
                Records
              </span>

              <strong>
                {
                  predictionHistory.length
                }
              </strong>

              <small>
                Loaded into dashboard
              </small>
            </div>

            <div className="system-card">
              <span>
                API limit
              </span>

              <strong>
                200
              </strong>

              <small>
                Maximum history records
                returned per request
              </small>
            </div>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="MODEL FEATURES"
            title="Features currently configured"
          />

          <div className="feature-list">
            {features.map(
              (
                feature,
                index
              ) => (
                <div
                  key={
                    feature
                  }
                  className="feature-item"
                >
                  <span>
                    {String(
                      index + 1
                    ).padStart(
                      2,
                      "0"
                    )}
                  </span>

                  <strong>
                    {feature}
                  </strong>
                </div>
              )
            )}
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="APPLICATION"
            title="WaterGuard version information"
          />

          <div className="info-grid">
            <div>
              <span>
                Application
              </span>

              <strong>
                {APP_NAME}
              </strong>
            </div>

            <div>
              <span>
                Version
              </span>

              <strong>
                {APP_VERSION}
              </strong>
            </div>

            <div>
              <span>
                Frontend
              </span>

              <strong>
                Next.js
              </strong>
            </div>

            <div>
              <span>
                Backend
              </span>

              <strong>
                Flask
              </strong>
            </div>

            <div>
              <span>
                ML framework
              </span>

              <strong>
                scikit-learn
              </strong>
            </div>

            <div>
              <span>
                Storage
              </span>

              <strong>
                SQLite
              </strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow="ARCHITECTURE"
            title="Application flow"
          />

          <div className="architecture">
            <div className="architecture-step">
              <span>
                01
              </span>

              <strong>
                User input
              </strong>

              <p>
                The operator enters water,
                weather and demand
                indicators.
              </p>
            </div>

            <div className="architecture-arrow">
              →
            </div>

            <div className="architecture-step">
              <span>
                02
              </span>

              <strong>
                Next.js frontend
              </strong>

              <p>
                The dashboard validates and
                sends the input to the API.
              </p>
            </div>

            <div className="architecture-arrow">
              →
            </div>

            <div className="architecture-step">
              <span>
                03
              </span>

              <strong>
                Flask API
              </strong>

              <p>
                The backend prepares the
                feature vector and calls the
                trained models.
              </p>
            </div>

            <div className="architecture-arrow">
              →
            </div>

            <div className="architecture-step">
              <span>
                04
              </span>

              <strong>
                ML models
              </strong>

              <p>
                Separate models produce
                24-hour and 48-hour risk
                probabilities.
              </p>
            </div>

            <div className="architecture-arrow">
              →
            </div>

            <div className="architecture-step">
              <span>
                05
              </span>

              <strong>
                Prediction history
              </strong>

              <p>
                Successful predictions are
                saved in the SQLite database.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }


/* ============================================================
   RECENT ACTIVITY COMPONENT
============================================================ */

  function RecentActivity() {
    const recent =
      predictionHistory.slice(
        0,
        5
      );

    return (
      <div className="panel">
        <SectionHeading
          eyebrow="RECENT ACTIVITY"
          title="Latest prediction records"
          description="The most recent successful predictions saved by the backend."
        />

        {recent.length ===
        0 ? (
          <EmptyState
            title="No recent activity"
            description="Prediction activity will appear here after the first successful prediction."
          />
        ) : (
          <div className="activity-list">
            {recent.map(
              (record) => (
                <div
                  className="activity-item"
                  key={
                    record.id
                  }
                >
                  <div className="activity-icon">
                    {record.status_24h ===
                    "CRITICAL"
                      ? "!"
                      : record.status_24h ===
                        "HIGH"
                      ? "▲"
                      : record.status_24h ===
                        "MODERATE"
                      ? "◆"
                      : "✓"}
                  </div>

                  <div className="activity-content">
                    <strong>
                      Prediction #
                      {
                        record.id
                      }
                    </strong>

                    <span>
                      24h risk:{" "}
                      {formatPercent(
                        record.risk_24h,
                        2
                      )}
                    </span>

                    <small>
                      {formatDate(
                        record.created_at
                      )}
                    </small>
                  </div>

                  <StatusBadge
                    status={
                      record.status_24h
                    }
                  />
                </div>
              )
            )}
          </div>
        )}
      </div>
    );
  }


/* ============================================================
   QUICK SYSTEM STATUS COMPONENT
============================================================ */

  function QuickSystemStatus() {
    return (
      <div className="panel">
        <SectionHeading
          eyebrow="SYSTEM STATUS"
          title="WaterGuard services"
        />

        <div className="quick-status">
          <div>
            <span>
              Prediction API
            </span>

            <StatusBadge
              status={
                online
                  ? "ONLINE"
                  : "OFFLINE"
              }
            />
          </div>

          <div>
            <span>
              24h model
            </span>

            <StatusBadge
              status={
                health?.model_24h_loaded
                  ? "LOADED"
                  : "OFFLINE"
              }
            />
          </div>

          <div>
            <span>
              48h model
            </span>

            <StatusBadge
              status={
                health?.model_48h_loaded
                  ? "LOADED"
                  : "OFFLINE"
              }
            />
          </div>

          <div>
            <span>
              Database
            </span>

            <StatusBadge
              status={
                health?.database_ready
                  ? "READY"
                  : "OFFLINE"
              }
            />
          </div>
        </div>
      </div>
    );
  }


/* ============================================================
   DASHBOARD SUMMARY COMPONENT
============================================================ */

  function DashboardSummary() {
    const latest =
      predictionHistory[0];

    return (
      <section className="summary-grid">
        <div className="summary-card">
          <div className="summary-card-top">
            <span>
              CURRENT STORAGE
            </span>

            <strong>
              {storage.toFixed(
                1
              )}
              %
            </strong>
          </div>

          <StorageBars
            value={storage}
          />

          <p>
            Based on the current water
            level entered into the dashboard.
          </p>
        </div>

        <div className="summary-card">
          <div className="summary-card-top">
            <span>
              SUPPLY / DEMAND
            </span>

            <strong>
              {balance >=
              0
                ? "+"
                : ""}
              {formatNumber(
                balance
              )}{" "}
              m³
            </strong>
          </div>

          <ProgressBar
            value={Math.min(
              100,
              Math.max(
                0,
                50 +
                  balance /
                    20
              )
            )}
          />

          <p>
            Difference between incoming
            water and consumption.
          </p>
        </div>

        <div className="summary-card">
          <div className="summary-card-top">
            <span>
              DRY PERIOD
            </span>

            <strong>
              {form.dry_days}
              {" "}
              days
            </strong>
          </div>

          <ProgressBar
            value={Math.min(
              100,
              Number(
                form.dry_days
              ) *
                5
            )}
          />

          <p>
            Consecutive dry days currently
            entered.
          </p>
        </div>

        <div className="summary-card">
          <div className="summary-card-top">
            <span>
              LATEST RISK
            </span>

            <strong>
              {latest
                ? formatPercent(
                    latest.risk_24h,
                    1
                  )
                : "—"}
            </strong>
          </div>

          <StatusBadge
            status={
              latest?.status_24h ||
              "LOW"
            }
          />

          <p>
            Most recent stored 24-hour
            prediction.
          </p>
        </div>
      </section>
    );
  }


/* ============================================================
   NAVIGATION HELPERS
============================================================ */

  const navigateTo =
    (target) => {
      setPage(
        target
      );

      window.scrollTo({
        top: 0,
        behavior:
          "smooth",
      });
    };


/* ============================================================
   MAIN PAGE CONTENT
============================================================ */

  function renderPage() {
    switch (page) {
      case "dashboard":
        return (
          <DashboardPage />
        );

      case "monitor":
        return (
          <MonitorPage />
        );

      case "prediction":
        return (
          <PredictionPage />
        );

      case "analytics":
        return (
          <AnalyticsPage />
        );

      case "performance":
        return (
          <PerformancePage />
        );

      case "history":
        return (
          <HistoryPage />
        );

      case "alerts":
        return (
          <AlertsPage />
        );

      case "scenario":
        return (
          <ScenarioPage />
        );

      case "reports":
        return (
          <ReportsPage />
        );

      case "system":
        return (
          <SystemPage />
        );

      default:
        return (
          <DashboardPage />
        );
    }
  }


/* ============================================================
   SIDEBAR
============================================================ */

function Sidebar() {
  const navigationItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "⌂",
      group: "main",
    },
    {
      id: "monitor",
      label: "Live Monitoring",
      icon: "◉",
      group: "main",
    },
    {
      id: "prediction",
      label: "Prediction",
      icon: "⌁",
      group: "main",
    },

    {
      id: "analytics",
      label: "Analytics",
      icon: "▥",
      group: "analysis",
    },
    {
      id: "performance",
      label: "Model Performance",
      icon: "◆",
      group: "analysis",
    },
    {
      id: "history",
      label: "Prediction History",
      icon: "◷",
      group: "analysis",
    },

    {
      id: "alerts",
      label: "Alerts Center",
      icon: "!",
      group: "tools",
    },
    {
      id: "reports",
      label: "Reports",
      icon: "▤",
      group: "tools",
    },
    {
      id: "system",
      label: "System Information",
      icon: "⚙",
      group: "tools",
    },
  ];

  const mainNavigation = navigationItems.filter(
    (item) => item.group === "main"
  );

  const analysisNavigation = navigationItems.filter(
    (item) => item.group === "analysis"
  );

  const toolsNavigation = navigationItems.filter(
    (item) => item.group === "tools"
  );

  const renderNavigationItem = (item) => (
    <button
      key={item.id}
      type="button"
      className={`nav-item ${
        page === item.id ? "active" : ""
      }`}
      onClick={() => {
        navigateTo(item.id);
        setSidebarOpen(false);
      }}
    >
      <span className="nav-icon">
        {item.icon}
      </span>

      <span className="nav-item-label">
        {item.label}
      </span>
    </button>
  );

  return (
    <aside
      className={`sidebar ${
        sidebarOpen ? "open" : ""
      }`}
    >
      {/* ======================================================
          BRAND
      ====================================================== */}

      <div className="brand">
        <div className="brand-mark">
          W
        </div>

        <div className="brand-text">
          <strong>
            WATERGUARD
          </strong>

          <span>
            EARLY WARNING
          </span>
        </div>
      </div>

      {/* ======================================================
          API STATUS
      ====================================================== */}

      <div className="sidebar-status">
        <span
          className={`status-dot ${
            online
              ? "online"
              : "offline"
          }`}
        />

        <span>
          API{" "}
          {online
            ? "online"
            : "offline"}
        </span>
      </div>

      {/* ======================================================
          NAVIGATION
      ====================================================== */}

      <nav
        className="sidebar-nav"
        aria-label="Main navigation"
      >

        {/* --------------------------------------------------
            MAIN
        -------------------------------------------------- */}

        <div className="nav-label">
          MAIN
        </div>

        {mainNavigation.map(
          renderNavigationItem
        )}

        {/* --------------------------------------------------
            ANALYSIS
        -------------------------------------------------- */}

        <div className="nav-label">
          ANALYSIS
        </div>

        {analysisNavigation.map(
          renderNavigationItem
        )}

        {/* --------------------------------------------------
            TOOLS
        -------------------------------------------------- */}

        <div className="nav-label">
          TOOLS
        </div>

        {toolsNavigation.map(
          renderNavigationItem
        )}

      </nav>

      {/* ======================================================
          SIDEBAR FOOTER
      ====================================================== */}

      <div className="sidebar-footer">

        <div className="sidebar-project">
          <span>
            PROJECT
          </span>

          <strong>
            Water Shortage
            Prediction
          </strong>

          <small>
            AI decision-support
            prototype
          </small>
        </div>

        <div className="version">
          v{APP_VERSION}
        </div>

      </div>
    </aside>
  );
}

/* ============================================================
   TOP HEADER
============================================================ */

function TopHeader() {
  const navigationItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "⌂",
      group: "main",
    },
    {
      id: "monitor",
      label: "Live Monitoring",
      icon: "◉",
      group: "main",
    },
    {
      id: "prediction",
      label: "Prediction",
      icon: "⌁",
      group: "main",
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: "▥",
      group: "analysis",
    },
    {
      id: "performance",
      label: "Model Performance",
      icon: "◆",
      group: "analysis",
    },
    {
      id: "history",
      label: "Prediction History",
      icon: "◷",
      group: "analysis",
    },
    {
      id: "alerts",
      label: "Alerts Center",
      icon: "!",
      group: "tools",
    },
    {
      id: "reports",
      label: "Reports",
      icon: "▤",
      group: "tools",
    },
    {
      id: "system",
      label: "System Information",
      icon: "⚙",
      group: "tools",
    },
  ];

  const currentPage =
    navigationItems.find(
      (item) => item.id === page
    );

  const pageTitle =
    currentPage?.label ||
    "WaterGuard";

  return (
    <header className="top-header">

      {/* ====================================================
          MOBILE MENU
      ==================================================== */}

      <button
        type="button"
        className="mobile-menu-button"
        onClick={() =>
          setSidebarOpen(true)
        }
        aria-label="Open navigation"
      >
        ☰
      </button>

      {/* ====================================================
          PAGE TITLE
      ==================================================== */}

      <div className="header-page-info">
        <div className="breadcrumb">
          WaterGuard
          <span>/</span>
          {pageTitle}
        </div>

        <h1>
          {pageTitle}
        </h1>
      </div>

      {/* ====================================================
          HEADER ACTIONS
      ==================================================== */}

      <div className="header-actions">

        <div
          className={`header-api-status ${
            online
              ? "online"
              : "offline"
          }`}
        >
          <span className="status-dot" />

          <span>
            {online
              ? "System Online"
              : "API Offline"}
          </span>
        </div>

        <button
          type="button"
          className="header-refresh"
          onClick={() => {
            if (
              typeof refreshData ===
              "function"
            ) {
              refreshData();
            }
          }}
          title="Refresh data"
          aria-label="Refresh data"
        >
          ↻
        </button>

      </div>

    </header>
  );
}


/* ============================================================
   FOOTER
============================================================ */

  function Footer() {
    return (
      <footer className="app-footer">
        <div>
          <strong>
            WaterGuard
          </strong>

          <span>
            Water Shortage Early-Warning
            System
          </span>
        </div>

        <div>
          <span>
            Vertëx solutions™
      
          </span>
        </div>
      </footer>
    );
  }


/* ============================================================
   FINAL APPLICATION LAYOUT
============================================================ */

  return (
    <div className="app-shell">
      <Sidebar />

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() =>
            setSidebarOpen(
              false
            )
          }
        />
      )}

      <main className="main-content">
        <TopHeader />

        <div className="page-content">
          {renderPage()}

          {page ===
            "dashboard" && (
            <section className="dashboard-bottom">
              <RecentActivity />

              <QuickSystemStatus />
            </section>
          )}
        </div>

        <Footer />
      </main>
    </div>
  );
}