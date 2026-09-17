"use client";

import { useEffect, useState } from "react";

const API = "http://127.0.0.1:5000";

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

function tone(value) {
  if (value == null) return "ready";

  if (value < 30) return "low";

  if (value < 60) return "moderate";

  if (value < 80) return "high";

  return "critical";
}

function RiskCard({
  title,
  value,
  status,
}) {
  const t = tone(value);

  return (
    <div className={`risk-card ${t}`}>

      <div className="risk-top">

        <span>
          {title}
        </span>

        <span className="risk-dot"></span>

      </div>

      <strong>
        {value == null
          ? "—"
          : `${value}%`}
      </strong>

      <div className="risk-bottom">

        <b>
          {status || "READY"}
        </b>

        {value != null && (
          <span>
            shortage probability
          </span>
        )}

      </div>

    </div>
  );
}


function StorageBars() {

  const values = [
    72,
    69,
    66,
    63,
    59,
    56,
    52,
  ];

  const days = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
  ];

  return (
    <div className="storage-chart">

      {values.map((value, index) => (

        <div
          className="chart-column"
          key={days[index]}
        >

          <div className="chart-value">
            {value}%
          </div>

          <div className="bar-track">

            <div
              className="chart-bar"
              style={{
                height: `${value}%`,
              }}
            ></div>

          </div>

          <span>
            {days[index]}
          </span>

        </div>

      ))}

    </div>
  );
}


function Signal({
  label,
  value,
  type = "normal",
}) {

  return (
    <div
      className={`signal ${type}`}
    >

      <div className="signal-indicator"></div>

      <div>

        <span>
          {label}
        </span>

        <strong>
          {value}
        </strong>

      </div>

    </div>
  );
}


export default function Home() {

  const [
    page,
    setPage,
  ] = useState("dashboard");


  const [
    form,
    setForm,
  ] = useState(initial);


  const [
    result,
    setResult,
  ] = useState(null);


  const [
    online,
    setOnline,
  ] = useState(false);


  const [
    loading,
    setLoading,
  ] = useState(false);


  const [
    error,
    setError,
  ] = useState("");


  const [
    performance,
    setPerformance,
  ] = useState(null);


  const [
    performanceLoading,
    setPerformanceLoading,
  ] = useState(false);


  // ==========================================================
  // CHECK API
  // ==========================================================

  useEffect(() => {

    const checkAPI = async () => {

      try {

        const response = await fetch(
          `${API}/api/health`
        );

        setOnline(response.ok);

      } catch {

        setOnline(false);

      }

    };

    checkAPI();

    const interval =
      setInterval(
        checkAPI,
        8000
      );

    return () =>
      clearInterval(interval);

  }, []);


  // ==========================================================
  // LOAD MODEL PERFORMANCE
  // ==========================================================

  useEffect(() => {

    const loadPerformance = async () => {

      setPerformanceLoading(true);

      try {

        const response =
          await fetch(
            `${API}/api/model-performance`
          );

        const data =
          await response.json();

        if (!response.ok) {

          throw new Error(
            data.error ||
            "Could not load model performance"
          );

        }

        setPerformance(data);

      } catch (error) {

        console.error(
          "Model performance error:",
          error
        );

      } finally {

        setPerformanceLoading(false);

      }

    };

    loadPerformance();

  }, []);


  // ==========================================================
  // UPDATE FORM
  // ==========================================================

  const update = (
    key,
    value
  ) => {

    setForm((current) => ({

      ...current,

      [key]: Number(value),

    }));

  };


  // ==========================================================
  // PREDICT
  // ==========================================================

  async function predict(event) {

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

            body: JSON.stringify(form),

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


      setResult(data);

      setOnline(true);

    } catch (err) {

      console.error(err);

      setError(
        err.message ||
        "Prediction failed"
      );

    } finally {

      setLoading(false);

    }

  }


  // ==========================================================
  // CALCULATIONS
  // ==========================================================

  const storage = Math.min(
    100,
    Math.max(
      0,
      (form.water_level_m3 / 2800) *
        100
    )
  );


  const balance =
    form.inflow_m3 -
    form.consumption_m3;


  const getRecommendation = () => {

    if (!result) {

      return {

        title:
          "Run an AI forecast",

        text:
          "Generate a prediction to receive an intelligent water-management recommendation.",

        type:
          "info",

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

        type:
          "critical",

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

        type:
          "high",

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

        type:
          "moderate",

      };

    }


    return {

      title:
        "Conditions currently stable",

      text:
        "The model indicates a relatively low shortage probability. Continue normal monitoring.",

      type:
        "low",

    };

  };


  const recommendation =
    getRecommendation();


  const storageSignal =
    storage < 30
      ? "critical"
      : storage < 50
      ? "warning"
      : "normal";


  const balanceSignal =
    balance < 0
      ? "critical"
      : balance < 100
      ? "warning"
      : "normal";


  const drySignal =
    form.dry_days >= 10
      ? "critical"
      : form.dry_days >= 7
      ? "warning"
      : "normal";


  const demandSignal =
    form.demand_change_7d_pct >= 10
      ? "critical"
      : form.demand_change_7d_pct >= 5
      ? "warning"
      : "normal";


  return (

    <div className="app">


      {/* =====================================================
          SIDEBAR
      ====================================================== */}

      <aside>

        <div className="logo">

          <span>
            ◆
          </span>

          <div>

            <b>
              WaterGuard
            </b>

            <small>
              Early Warning Platform
            </small>

          </div>

        </div>


        <nav>

          {[
            [
              "dashboard",
              "Dashboard",
              "⌂",
            ],

            [
              "monitor",
              "Live Monitoring",
              "◉",
            ],

            [
              "prediction",
              "AI Prediction",
              "✦",
            ],

            [
              "analytics",
              "Analytics",
              "▥",
            ],

            [
              "performance",
              "Model Performance",
              "◈",
            ],
            [
              "Prediction History",
              "Prediction History",
              "◈",
            ],

          ].map(
            ([
              key,
              label,
              icon,
            ]) => (

              <button
                key={key}
                className={
                  page === key
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setPage(key)
                }
              >

                <i>
                  {icon}
                </i>

                {label}

              </button>

            )
          )}

        </nav>


        <div className="side-status">

          <div className="api-status">

            <span
              className={
                online
                  ? "status-on"
                  : "status-off"
              }
            ></span>

            <div>

              <b>
                {
                  online
                    ? "AI service online"
                    : "AI service offline"
                }
              </b>

              <small>
                Flask prediction API
              </small>

            </div>

          </div>


          <label>
            PROTOTYPE • SYNTHETIC DATA
          </label>

        </div>

      </aside>


      {/* =====================================================
          MAIN CONTENT
      ====================================================== */}

      <main>


        <header>

          <div>

            <small className="breadcrumb">

              WATER MANAGEMENT /{" "}

              {page.toUpperCase()}

            </small>


            <h1>

              {page === "dashboard" &&
                "Water intelligence dashboard"}

              {page === "monitor" &&
                "Live system monitoring"}

              {page === "prediction" &&
                "AI shortage prediction"}

              {page === "analytics" &&
                "Water analytics"}

              {page === "performance" &&
                "AI model performance"}

            </h1>

          </div>


          <div className="connection">

            <span
              className={
                online
                  ? "status-on"
                  : "status-off"
              }
            ></span>

            {online
              ? "Connected"
              : "Offline"}

          </div>

        </header>


        {/* =====================================================
            DASHBOARD
        ====================================================== */}

        {page === "dashboard" && (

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
                  setPage("prediction")
                }
              >
                Run AI prediction →
              </button>

            </section>


            <section className="stats">

              <div className="stat">

                <small>
                  Current storage
                </small>

                <strong>
                  {form.water_level_m3.toLocaleString()}
                  {" "}m³
                </strong>

                <span>
                  {storage.toFixed(0)}%
                  {" "}estimated capacity
                </span>

              </div>


              <div className="stat">

                <small>
                  Daily inflow
                </small>

                <strong>
                  {form.inflow_m3.toLocaleString()}
                  {" "}m³
                </strong>

                <span>
                  Current supply
                </span>

              </div>


              <div className="stat">

                <small>
                  Daily consumption
                </small>

                <strong>
                  {form.consumption_m3.toLocaleString()}
                  {" "}m³
                </strong>

                <span
                  className={
                    balance < 0
                      ? "danger-text"
                      : ""
                  }
                >

                  {balance > 0
                    ? "+"
                    : ""}

                  {balance.toLocaleString()}
                  {" "}m³ balance

                </span>

              </div>


              <div className="stat">

                <small>
                  Dry period
                </small>

                <strong>
                  {form.dry_days}
                  {" "}days
                </strong>

                <span>
                  {form.dry_days >= 7
                    ? "Elevated condition"
                    : "Normal"}
                </span>

              </div>

            </section>


            <section className="dashboard-grid">


              <div className="panel">

                <div className="panel-heading">

                  <div>

                    <small>
                      AI FORECAST
                    </small>

                    <h3>
                      Shortage probability
                    </h3>

                  </div>

                  <span className="live-badge">
                    AI MODEL
                  </span>

                </div>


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
                  disabled={loading}
                >

                  {loading
                    ? "Analyzing conditions..."
                    : "Analyze current conditions"}

                </button>

              </div>


              <div className="panel">

                <div className="panel-heading">

                  <div>

                    <small>
                      STORAGE TREND
                    </small>

                    <h3>
                      7-day movement
                    </h3>

                  </div>

                </div>


                <StorageBars />


                <p className="muted">
                  Simulated monitoring
                  series for prototype
                  demonstration.
                </p>

              </div>

            </section>


            <section className="panel">

              <div className="panel-heading">

                <div>

                  <small>
                    DECISION SUPPORT
                  </small>

                  <h3>
                    Key warning signals
                  </h3>

                </div>

              </div>


              <div className="signals">

                <Signal
                  label="Storage level"
                  value={`${storage.toFixed(0)}%`}
                  type={storageSignal}
                />

                <Signal
                  label="Supply / demand"
                  value={`${
                    balance > 0
                      ? "+"
                      : ""
                  }${balance} m³`}
                  type={balanceSignal}
                />

                <Signal
                  label="Dry period"
                  value={`${form.dry_days} days`}
                  type={drySignal}
                />

                <Signal
                  label="Demand trend"
                  value={`+${form.demand_change_7d_pct}%`}
                  type={demandSignal}
                />

              </div>

            </section>


            <section
              className={`recommendation ${recommendation.type}`}
            >

              <div className="recommendation-icon">
                !
              </div>

              <div>

                <small>
                  RECOMMENDED ACTION
                </small>

                <h3>
                  {recommendation.title}
                </h3>

                <p>
                  {recommendation.text}
                </p>

              </div>

            </section>

          </>

        )}


        {/* =====================================================
            LIVE MONITORING
        ====================================================== */}

        {page === "monitor" && (

          <section className="panel page-panel">

            <small>
              LIVE MONITORING
            </small>

            <h2>
              Current system conditions
            </h2>

            <p className="muted">
              Adjust the measurements below
              to simulate incoming field
              observations.
            </p>


            <div className="monitor-overview">

              <div>

                <span>
                  Storage
                </span>

                <strong>
                  {storage.toFixed(0)}%
                </strong>

              </div>


              <div>

                <span>
                  Daily balance
                </span>

                <strong>
                  {balance} m³
                </strong>

              </div>


              <div>

                <span>
                  Dry days
                </span>

                <strong>
                  {form.dry_days}
                </strong>

              </div>

            </div>


            <div className="progress">

              <div
                style={{
                  width: `${storage}%`,
                }}
              ></div>

            </div>


            <div className="inputs">

              {fields
                .slice(0, 7)
                .map(
                  ([
                    key,
                    label,
                  ]) => (

                    <label key={key}>

                      {label}

                      <input
                        type="number"
                        step="any"
                        value={
                          form[key]
                        }
                        onChange={(e) =>
                          update(
                            key,
                            e.target.value
                          )
                        }
                      />

                    </label>

                  )
                )}

            </div>


            <button
              className="primary"
              onClick={predict}
              disabled={loading}
            >

              {loading
                ? "Analyzing..."
                : "Analyze conditions →"}

            </button>

          </section>

        )}


        {/* =====================================================
            AI PREDICTION
        ====================================================== */}

        {page === "prediction" && (

          <section className="prediction">


            <div className="panel">

              <small>
                AI PREDICTION ENGINE
              </small>

              <h2>
                Prediction inputs
              </h2>

              <p className="muted">
                Enter the latest water,
                weather, supply and demand
                measurements to generate a
                24/48-hour shortage forecast.
              </p>


              <form
                className="inputs"
                onSubmit={predict}
              >

                {fields.map(
                  ([
                    key,
                    label,
                  ]) => (

                    <label key={key}>

                      {label}

                      <input
                        type="number"
                        step="any"
                        value={
                          form[key]
                        }
                        onChange={(e) =>
                          update(
                            key,
                            e.target.value
                          )
                        }
                      />

                    </label>

                  )
                )}


                <label>

                  Previous shortage

                  <select
                    value={
                      form.previous_shortage
                    }
                    onChange={(e) =>
                      update(
                        "previous_shortage",
                        e.target.value
                      )
                    }
                  >

                    <option value="0">
                      No
                    </option>

                    <option value="1">
                      Yes
                    </option>

                  </select>

                </label>


                <button
                  className="primary"
                  type="submit"
                  disabled={loading}
                >

                  {loading
                    ? "Running AI model..."
                    : "Generate forecast"}

                </button>

              </form>


              {error && (

                <div className="error">

                  <strong>
                    Prediction error
                  </strong>

                  <span>
                    {error}
                  </span>

                </div>

              )}

            </div>


            <div className="prediction-output">


              <div className="panel">

                <div className="panel-heading">

                  <div>

                    <small>
                      MODEL OUTPUT
                    </small>

                    <h2>
                      Risk forecast
                    </h2>

                  </div>


                  {result && (

                    <span className="live-badge">
                      CALCULATED
                    </span>

                  )}

                </div>


                <RiskCard
                  title="24-hour shortage risk"
                  value={
                    result?.risk_24h
                  }
                  status={
                    result?.status_24h
                  }
                />


                <RiskCard
                  title="48-hour shortage risk"
                  value={
                    result?.risk_48h
                  }
                  status={
                    result?.status_48h
                  }
                />


                {!result && (

                  <div className="empty-output">

                    <div>
                      ✦
                    </div>

                    <strong>
                      Waiting for prediction
                    </strong>

                    <p>
                      Enter the current
                      conditions and generate
                      a forecast.
                    </p>

                  </div>

                )}

              </div>


              <div
                className={`recommendation ${recommendation.type}`}
              >

                <div className="recommendation-icon">
                  !
                </div>

                <div>

                  <small>
                    AI DECISION SUPPORT
                  </small>

                  <h3>
                    {recommendation.title}
                  </h3>

                  <p>
                    {recommendation.text}
                  </p>

                </div>

              </div>


              <div className="panel methodology">

                <small>
                  MODEL INFORMATION
                </small>

                <h3>
                  How WaterGuard evaluates risk
                </h3>


                <div className="method-grid">

                  <span>
                    Storage level
                  </span>

                  <span>
                    Water inflow
                  </span>

                  <span>
                    Consumption
                  </span>

                  <span>
                    Rainfall
                  </span>

                  <span>
                    Temperature
                  </span>

                  <span>
                    Humidity
                  </span>

                  <span>
                    Dry period
                  </span>

                  <span>
                    Demand trend
                  </span>

                </div>


                <p className="note">

                  The prototype models were
                  trained using synthetic data.
                  Real-world deployment would
                  require validated utility,
                  sensor and weather datasets.

                </p>

              </div>

            </div>

          </section>

        )}


        {/* =====================================================
            ANALYTICS
        ====================================================== */}

        {page === "analytics" && (

          <>

            <section className="analytics-summary">

              <div className="analytics-card">

                <span>
                  Average storage
                </span>

                <strong>
                  62%
                </strong>

                <small>
                  7-day simulated average
                </small>

              </div>


              <div className="analytics-card">

                <span>
                  Demand trend
                </span>

                <strong>
                  +8.7%
                </strong>

                <small>
                  Compared with previous period
                </small>

              </div>


              <div className="analytics-card">

                <span>
                  Supply trend
                </span>

                <strong>
                  -24%
                </strong>

                <small>
                  Recent simulated movement
                </small>

              </div>


              <div className="analytics-card">

                <span>
                  Dry period
                </span>

                <strong>
                  {form.dry_days}
                </strong>

                <small>
                  Current consecutive dry days
                </small>

              </div>

            </section>


            <section className="dashboard-grid">


              <div className="panel">

                <small>
                  STORAGE ANALYTICS
                </small>

                <h2>
                  Seven-day storage trend
                </h2>

                <StorageBars />

                <p className="muted">
                  This chart represents the
                  current prototype monitoring
                  dataset.
                </p>

              </div>


              <div className="panel">

                <small>
                  SYSTEM HEALTH
                </small>

                <h2>
                  Current indicators
                </h2>


                <div className="health-list">

                  <div>

                    <span>
                      AI prediction service
                    </span>

                    <b
                      className={
                        online
                          ? "healthy"
                          : "unhealthy"
                      }
                    >
                      {online
                        ? "ONLINE"
                        : "OFFLINE"}
                    </b>

                  </div>


                  <div>

                    <span>
                      Data source
                    </span>

                    <b className="healthy">
                      SYNTHETIC
                    </b>

                  </div>


                  <div>

                    <span>
                      24-hour model
                    </span>

                    <b className="healthy">
                      READY
                    </b>

                  </div>


                  <div>

                    <span>
                      48-hour model
                    </span>

                    <b className="healthy">
                      READY
                    </b>

                  </div>

                </div>

              </div>

            </section>


            <section className="panel">

              <small>
                PROJECT METRICS
              </small>

              <h2>
                WaterGuard monitoring indicators
              </h2>


              <div className="metric-table">

                <div className="metric-row header-row">

                  <span>
                    Indicator
                  </span>

                  <span>
                    Current value
                  </span>

                  <span>
                    Condition
                  </span>

                </div>


                <div className="metric-row">

                  <span>
                    Water level
                  </span>

                  <strong>
                    {form.water_level_m3} m³
                  </strong>

                  <b>
                    {storage.toFixed(0)}%
                    {" "}capacity
                  </b>

                </div>


                <div className="metric-row">

                  <span>
                    Inflow
                  </span>

                  <strong>
                    {form.inflow_m3}
                    {" "}m³/day
                  </strong>

                  <b>
                    Supply
                  </b>

                </div>


                <div className="metric-row">

                  <span>
                    Consumption
                  </span>

                  <strong>
                    {form.consumption_m3}
                    {" "}m³/day
                  </strong>

                  <b>
                    Demand
                  </b>

                </div>


                <div className="metric-row">

                  <span>
                    Rainfall
                  </span>

                  <strong>
                    {form.rainfall_mm}
                    {" "}mm
                  </strong>

                  <b>
                    {form.rainfall_mm === 0
                      ? "Dry"
                      : "Present"}
                  </b>

                </div>


                <div className="metric-row">

                  <span>
                    Demand change
                  </span>

                  <strong>
                    +{form.demand_change_7d_pct}%
                  </strong>

                  <b>
                    7-day trend
                  </b>

                </div>

              </div>

            </section>

          </>

        )}


        {/* =====================================================
            MODEL PERFORMANCE
        ====================================================== */}

        {page === "performance" && (

          <section>

            <div className="panel">

              <div className="panel-heading">

                <div>

                  <small>
                    MODEL EVALUATION
                  </small>

                  <h2>
                    AI model performance
                  </h2>

                </div>


                <span className="live-badge">
                  LOGISTIC REGRESSION
                </span>

              </div>


              <p className="muted">

                Performance metrics for the
                WaterGuard shortage prediction
                models using the synthetic
                prototype dataset.

              </p>


              {performanceLoading && (

                <div className="empty-output">

                  <div>
                    ◌
                  </div>

                  <strong>
                    Loading model performance...
                  </strong>

                  <p>
                    Please wait while the
                    evaluation metrics are
                    calculated.
                  </p>

                </div>

              )}


              {!performanceLoading &&
                performance && (

                  <>

                    {/* 24 HOUR */}

                    <div className="performance-section">

                      <div className="model-title">

                        <div>

                          <small>
                            FORECAST HORIZON
                          </small>

                          <h3>
                            24-hour model
                          </h3>

                        </div>

                        <span className="model-ready">
                          READY
                        </span>

                      </div>


                      <div className="performance-grid">

                        <div className="performance-card">

                          <span>
                            Accuracy
                          </span>

                          <strong>
                            {
                              performance
                                .model_24h
                                .accuracy
                            }%
                          </strong>

                          <small>
                            Overall correctness
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            Precision
                          </span>

                          <strong>
                            {
                              performance
                                .model_24h
                                .precision
                            }%
                          </strong>

                          <small>
                            Positive prediction quality
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            Recall
                          </span>

                          <strong>
                            {
                              performance
                                .model_24h
                                .recall
                            }%
                          </strong>

                          <small>
                            Shortages detected
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            F1-score
                          </span>

                          <strong>
                            {
                              performance
                                .model_24h
                                .f1_score
                            }%
                          </strong>

                          <small>
                            Precision / recall balance
                          </small>

                        </div>

                      </div>


                      <div className="confusion">

                        <h3>
                          24-hour confusion matrix
                        </h3>


                        <div className="matrix">

                          <div className="matrix-label"></div>

                          <div className="matrix-heading">
                            Predicted: No shortage
                          </div>

                          <div className="matrix-heading">
                            Predicted: Shortage
                          </div>


                          <div className="matrix-heading">
                            Actual: No shortage
                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_24h
                                .confusion_matrix[0][0]
                            }

                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_24h
                                .confusion_matrix[0][1]
                            }

                          </div>


                          <div className="matrix-heading">
                            Actual: Shortage
                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_24h
                                .confusion_matrix[1][0]
                            }

                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_24h
                                .confusion_matrix[1][1]
                            }

                          </div>

                        </div>

                      </div>

                    </div>


                    {/* 48 HOUR */}

                    <div className="performance-section">

                      <div className="model-title">

                        <div>

                          <small>
                            FORECAST HORIZON
                          </small>

                          <h3>
                            48-hour model
                          </h3>

                        </div>

                        <span className="model-ready">
                          READY
                        </span>

                      </div>


                      <div className="performance-grid">

                        <div className="performance-card">

                          <span>
                            Accuracy
                          </span>

                          <strong>
                            {
                              performance
                                .model_48h
                                .accuracy
                            }%
                          </strong>

                          <small>
                            Overall correctness
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            Precision
                          </span>

                          <strong>
                            {
                              performance
                                .model_48h
                                .precision
                            }%
                          </strong>

                          <small>
                            Positive prediction quality
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            Recall
                          </span>

                          <strong>
                            {
                              performance
                                .model_48h
                                .recall
                            }%
                          </strong>

                          <small>
                            Shortages detected
                          </small>

                        </div>


                        <div className="performance-card">

                          <span>
                            F1-score
                          </span>

                          <strong>
                            {
                              performance
                                .model_48h
                                .f1_score
                            }%
                          </strong>

                          <small>
                            Precision / recall balance
                          </small>

                        </div>

                      </div>


                      <div className="confusion">

                        <h3>
                          48-hour confusion matrix
                        </h3>


                        <div className="matrix">

                          <div className="matrix-label"></div>

                          <div className="matrix-heading">
                            Predicted: No shortage
                          </div>

                          <div className="matrix-heading">
                            Predicted: Shortage
                          </div>


                          <div className="matrix-heading">
                            Actual: No shortage
                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_48h
                                .confusion_matrix[0][0]
                            }

                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_48h
                                .confusion_matrix[0][1]
                            }

                          </div>


                          <div className="matrix-heading">
                            Actual: Shortage
                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_48h
                                .confusion_matrix[1][0]
                            }

                          </div>


                          <div className="matrix-cell">

                            {
                              performance
                                .model_48h
                                .confusion_matrix[1][1]
                            }

                          </div>

                        </div>

                      </div>

                    </div>


                    <div className="recommendation low">

                      <div className="recommendation-icon">
                        ✓
                      </div>

                      <div>

                        <small>
                          MODEL STATUS
                        </small>

                        <h3>
                          Prediction engine operational
                        </h3>

                        <p>

                          Both forecasting models
                          are loaded and responding
                          through the Flask prediction
                          API. The evaluation shown
                          above is based on the
                          synthetic prototype dataset.

                        </p>

                      </div>

                    </div>

                  </>

                )}


              {!performanceLoading &&
                !performance && (

                  <div className="error">

                    <strong>
                      Model metrics unavailable
                    </strong>

                    <span>

                      Make sure the Flask backend
                      is running and
                      /api/model-performance is
                      available.

                    </span>

                  </div>

                )}

            </div>

          </section>

        )}


        <footer>

          WaterGuard • Intelligent
          water-shortage early warning •
           project prototype

        </footer>


      </main>

    </div>
  );
}