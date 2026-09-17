from pathlib import Path
from datetime import datetime, timezone
import sqlite3
import json
import traceback

from flask import Flask, request, jsonify
from flask_cors import CORS

import joblib
import pandas as pd


# ============================================================
# WATERGUARD BACKEND
# ============================================================

app = Flask(__name__)

# Allow the Next.js frontend to communicate with Flask
CORS(app)


# ============================================================
# PATHS
# ============================================================

ROOT = Path(__file__).resolve().parent.parent

ML_DIR = ROOT / "ml"
DATA_DIR = ROOT / "data"

MODEL_24H_PATH = ML_DIR / "water_shortage_model_24h.pkl"
MODEL_48H_PATH = ML_DIR / "water_shortage_model_48h.pkl"

FEATURES_PATH = ML_DIR / "model_features.json"
PERFORMANCE_PATH = ML_DIR / "model_performance.json"

DATABASE_PATH = DATA_DIR / "waterguard.db"


print()
print("=" * 70)
print("WATERGUARD BACKEND STARTING")
print("=" * 70)
print("Project root :", ROOT)
print("ML directory :", ML_DIR)
print("Data folder  :", DATA_DIR)
print("Database     :", DATABASE_PATH)
print("=" * 70)


# ============================================================
# EXPECTED FEATURES
# ============================================================

DEFAULT_FEATURES = [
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
]


# ============================================================
# LOAD FEATURES
# ============================================================

FEATURES = DEFAULT_FEATURES.copy()

try:

    if FEATURES_PATH.exists():

        with open(
            FEATURES_PATH,
            "r",
            encoding="utf-8"
        ) as file:

            metadata = json.load(file)


        if isinstance(metadata, dict):

            loaded_features = metadata.get(
                "features"
            )

            if (
                isinstance(loaded_features, list)
                and len(loaded_features) > 0
            ):

                FEATURES = loaded_features


    print()
    print("FEATURES LOADED")
    print("-" * 70)

    for index, feature in enumerate(
        FEATURES,
        start=1
    ):

        print(
            f"{index:02d}. {feature}"
        )

except Exception as error:

    print()
    print("WARNING: Could not load model_features.json")
    print(error)

    print()
    print("Using default feature list.")

    FEATURES = DEFAULT_FEATURES.copy()


# ============================================================
# LOAD MODELS
# ============================================================

MODEL_24H = None
MODEL_48H = None

MODEL_24H_ERROR = None
MODEL_48H_ERROR = None


def load_model(path):

    if not path.exists():

        raise FileNotFoundError(
            f"Model file does not exist: {path}"
        )

    return joblib.load(path)


try:

    MODEL_24H = load_model(
        MODEL_24H_PATH
    )

    print()
    print("24-HOUR MODEL: LOADED")

except Exception as error:

    MODEL_24H_ERROR = str(error)

    print()
    print("24-HOUR MODEL: FAILED")
    print(error)


try:

    MODEL_48H = load_model(
        MODEL_48H_PATH
    )

    print("48-HOUR MODEL: LOADED")

except Exception as error:

    MODEL_48H_ERROR = str(error)

    print("48-HOUR MODEL: FAILED")
    print(error)


# ============================================================
# MODEL COMPATIBILITY
# ============================================================

def prepare_model(model, model_name):

    if model is None:

        return None


    try:

        # ----------------------------------------------------
        # Pipeline
        # ----------------------------------------------------

        if hasattr(
            model,
            "named_steps"
        ):

            print(
                f"{model_name}: Pipeline detected"
            )

            print(
                f"{model_name} steps:",
                list(
                    model.named_steps.keys()
                )
            )


            # Find the estimator inside the pipeline
            for step_name, step_model in (
                model.named_steps.items()
            ):

                print(
                    f"{model_name}: "
                    f"step={step_name}, "
                    f"type={type(step_model).__name__}"
                )


                # LogisticRegression compatibility
                if (
                    type(step_model).__name__
                    == "LogisticRegression"
                ):

                    if not hasattr(
                        step_model,
                        "multi_class"
                    ):

                        try:

                            step_model.multi_class = "auto"

                            print(
                                f"{model_name}: "
                                "added multi_class='auto'"
                            )

                        except Exception as error:

                            print(
                                f"{model_name}: "
                                "could not set multi_class"
                            )

                            print(error)


            return model


        # ----------------------------------------------------
        # Direct LogisticRegression model
        # ----------------------------------------------------

        if (
            type(model).__name__
            == "LogisticRegression"
        ):

            print(
                f"{model_name}: "
                "Direct LogisticRegression detected"
            )


            if not hasattr(
                model,
                "multi_class"
            ):

                try:

                    model.multi_class = "auto"

                    print(
                        f"{model_name}: "
                        "added multi_class='auto'"
                    )

                except Exception as error:

                    print(
                        f"{model_name}: "
                        "could not set multi_class"
                    )

                    print(error)


        return model


    except Exception as error:

        print(
            f"{model_name}: "
            "compatibility preparation failed"
        )

        print(error)

        return model


MODEL_24H = prepare_model(
    MODEL_24H,
    "24H MODEL"
)

MODEL_48H = prepare_model(
    MODEL_48H,
    "48H MODEL"
)


MODELS_LOADED = (
    MODEL_24H is not None
    and MODEL_48H is not None
)


# ============================================================
# DATABASE
# ============================================================

def get_db():

    DATA_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    connection = sqlite3.connect(
        str(DATABASE_PATH)
    )

    connection.row_factory = sqlite3.Row

    return connection


# ============================================================
# INITIALIZE DATABASE
# ============================================================

def init_database():

    try:

        connection = get_db()

        cursor = connection.cursor()


        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                created_at TEXT NOT NULL,

                water_level_m3 REAL NOT NULL,
                inflow_m3 REAL NOT NULL,
                consumption_m3 REAL NOT NULL,

                rainfall_mm REAL NOT NULL,
                temperature_c REAL NOT NULL,
                humidity_pct REAL NOT NULL,

                dry_days REAL NOT NULL,

                level_change_3d_m3 REAL NOT NULL,
                level_change_7d_m3 REAL NOT NULL,

                inflow_change_3d_m3 REAL NOT NULL,

                demand_change_7d_pct REAL NOT NULL,

                previous_shortage REAL NOT NULL,

                risk_24h REAL NOT NULL,
                risk_48h REAL NOT NULL,

                status_24h TEXT NOT NULL,
                status_48h TEXT NOT NULL,

                prediction_24h INTEGER NOT NULL,
                prediction_48h INTEGER NOT NULL

            )
            """
        )


        connection.commit()

        connection.close()

        print()
        print(
            "DATABASE: READY"
        )

        print(
            f"Database file: {DATABASE_PATH}"
        )

        return True


    except Exception as error:

        print()
        print(
            "DATABASE INITIALIZATION ERROR"
        )

        print(error)

        traceback.print_exc()

        return False


DATABASE_READY = init_database()


# ============================================================
# RISK LEVEL
# ============================================================

def risk_level(probability):

    probability = float(
        probability
    )


    if probability < 0.30:

        return "LOW"


    if probability < 0.60:

        return "MODERATE"


    if probability < 0.80:

        return "HIGH"


    return "CRITICAL"


# ============================================================
# LOAD MODEL PERFORMANCE
# ============================================================

def load_performance():

    try:

        if not PERFORMANCE_PATH.exists():

            return None


        with open(
            PERFORMANCE_PATH,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)


    except Exception as error:

        print(
            "MODEL PERFORMANCE ERROR:"
        )

        print(error)

        return None


# ============================================================
# HEALTH
# ============================================================

@app.get("/api/health")
def health():

    return jsonify({

        "status": "online",

        "service":
            "Water Shortage Prediction API",

        "models_loaded":
            MODELS_LOADED,

        "model_24h_loaded":
            MODEL_24H is not None,

        "model_48h_loaded":
            MODEL_48H is not None,

        "database_ready":
            DATABASE_READY,

        "performance_loaded":
            load_performance() is not None,

        "features_loaded":
            len(FEATURES),

        "database":
            DATABASE_PATH.name

    })


# ============================================================
# MODEL INFO
# ============================================================

@app.get("/api/model-info")
def model_info():

    return jsonify({

        "model_24h":
            "Logistic Regression",

        "model_48h":
            "Logistic Regression",

        "features":
            FEATURES,

        "number_of_features":
            len(FEATURES),

        "data_type":
            "synthetic",

        "models_loaded":
            MODELS_LOADED,

        "model_24h_loaded":
            MODEL_24H is not None,

        "model_48h_loaded":
            MODEL_48H is not None

    })


# ============================================================
# MODEL PERFORMANCE
# ============================================================

@app.get("/api/model-performance")
def model_performance():

    performance = load_performance()


    if performance is None:

        return jsonify({

            "error":
                "Model performance data is unavailable. "
                "Run python ml/train_models.py first.",

            "model_24h": {

                "model":
                    "Logistic Regression",

                "forecast":
                    "24 hours",

                "accuracy":
                    0,

                "precision":
                    0,

                "recall":
                    0,

                "f1_score":
                    0,

                "confusion_matrix":
                    [
                        [0, 0],
                        [0, 0]
                    ]

            },

            "model_48h": {

                "model":
                    "Logistic Regression",

                "forecast":
                    "48 hours",

                "accuracy":
                    0,

                "precision":
                    0,

                "recall":
                    0,

                "f1_score":
                    0,

                "confusion_matrix":
                    [
                        [0, 0],
                        [0, 0]
                    ]

            }

        }), 503


    return jsonify(
        performance
    )


# ============================================================
# SAVE PREDICTION
# ============================================================

def save_prediction(
    data,
    probability_24h,
    probability_48h,
    status_24h,
    status_48h
):

    connection = None


    try:

        connection = get_db()

        cursor = connection.cursor()


        created_at = (
            datetime.now(
                timezone.utc
            ).isoformat()
        )


        cursor.execute(
            """
            INSERT INTO predictions (

                created_at,

                water_level_m3,
                inflow_m3,
                consumption_m3,

                rainfall_mm,
                temperature_c,
                humidity_pct,

                dry_days,

                level_change_3d_m3,
                level_change_7d_m3,

                inflow_change_3d_m3,

                demand_change_7d_pct,

                previous_shortage,

                risk_24h,
                risk_48h,

                status_24h,
                status_48h,

                prediction_24h,
                prediction_48h

            )

            VALUES (
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                ?
            )
            """,

            (

                created_at,

                float(
                    data["water_level_m3"]
                ),

                float(
                    data["inflow_m3"]
                ),

                float(
                    data["consumption_m3"]
                ),

                float(
                    data["rainfall_mm"]
                ),

                float(
                    data["temperature_c"]
                ),

                float(
                    data["humidity_pct"]
                ),

                float(
                    data["dry_days"]
                ),

                float(
                    data["level_change_3d_m3"]
                ),

                float(
                    data["level_change_7d_m3"]
                ),

                float(
                    data["inflow_change_3d_m3"]
                ),

                float(
                    data["demand_change_7d_pct"]
                ),

                float(
                    data["previous_shortage"]
                ),

                round(
                    probability_24h * 100,
                    2
                ),

                round(
                    probability_48h * 100,
                    2
                ),

                status_24h,

                status_48h,

                int(
                    probability_24h >= 0.50
                ),

                int(
                    probability_48h >= 0.50
                )

            )
        )


        prediction_id = cursor.lastrowid


        connection.commit()


        print()
        print(
            f"Prediction saved successfully. "
            f"ID = {prediction_id}"
        )


        return prediction_id


    except Exception as error:

        print()
        print(
            "DATABASE SAVE ERROR:"
        )

        print(error)

        traceback.print_exc()

        raise


    finally:

        if connection is not None:

            connection.close()


# ============================================================
# PREDICT
# ============================================================

@app.post("/api/predict")
def predict():

    print()
    print("=" * 70)
    print("NEW PREDICTION REQUEST")
    print("=" * 70)


    # --------------------------------------------------------
    # Check models
    # --------------------------------------------------------

    if MODEL_24H is None:

        return jsonify({

            "error":
                "24-hour machine learning model "
                "could not be loaded.",

            "details":
                MODEL_24H_ERROR

        }), 500


    if MODEL_48H is None:

        return jsonify({

            "error":
                "48-hour machine learning model "
                "could not be loaded.",

            "details":
                MODEL_48H_ERROR

        }), 500


    # --------------------------------------------------------
    # Read JSON
    # --------------------------------------------------------

    data = request.get_json(
        silent=True
    )


    if data is None:

        return jsonify({

            "error":
                "Request body must contain valid JSON."

        }), 400


    print(
        "Received data:"
    )

    print(data)


    # --------------------------------------------------------
    # Validate fields
    # --------------------------------------------------------

    missing = []

    for feature in FEATURES:

        if feature not in data:

            missing.append(
                feature
            )


    if missing:

        print(
            "Missing fields:",
            missing
        )


        return jsonify({

            "error":
                "Missing required fields",

            "missing_fields":
                missing

        }), 400


    try:

        # ----------------------------------------------------
        # Convert values
        # ----------------------------------------------------

        values = {}

        for feature in FEATURES:

            value = data[feature]

            if value is None:

                raise ValueError(
                    f"{feature} cannot be empty"
                )


            values[feature] = float(
                value
            )


        print()
        print(
            "Numeric values:"
        )

        print(values)


        # ----------------------------------------------------
        # Create DataFrame
        # ----------------------------------------------------

        row = pd.DataFrame(
            [values],
            columns=FEATURES
        )


        print()
        print(
            "Prediction DataFrame:"
        )

        print(row)


        # ----------------------------------------------------
        # 24-HOUR MODEL
        # ----------------------------------------------------

        print()
        print(
            "Running 24-hour model..."
        )


        probabilities_24h = (
            MODEL_24H.predict_proba(row)
        )


        print(
            "24-hour probabilities:",
            probabilities_24h
        )


        if probabilities_24h.shape[1] < 2:

            raise RuntimeError(
                "24-hour model does not return "
                "two probability classes."
            )


        probability_24h = float(
            probabilities_24h[0][1]
        )


        # ----------------------------------------------------
        # 48-HOUR MODEL
        # ----------------------------------------------------

        print()
        print(
            "Running 48-hour model..."
        )


        probabilities_48h = (
            MODEL_48H.predict_proba(row)
        )


        print(
            "48-hour probabilities:",
            probabilities_48h
        )


        if probabilities_48h.shape[1] < 2:

            raise RuntimeError(
                "48-hour model does not return "
                "two probability classes."
            )


        probability_48h = float(
            probabilities_48h[0][1]
        )


        # ----------------------------------------------------
        # Risk levels
        # ----------------------------------------------------

        status_24h = risk_level(
            probability_24h
        )

        status_48h = risk_level(
            probability_48h
        )


        print()
        print(
            "RESULT"
        )

        print(
            "24-hour:",
            probability_24h,
            status_24h
        )

        print(
            "48-hour:",
            probability_48h,
            status_48h
        )


        # ----------------------------------------------------
        # Save history
        # ----------------------------------------------------

        prediction_id = save_prediction(

            values,

            probability_24h,

            probability_48h,

            status_24h,

            status_48h

        )


        # ----------------------------------------------------
        # Response
        # ----------------------------------------------------

        response = {

            "success":
                True,

            "prediction_id":
                prediction_id,

            "risk_24h":
                round(
                    probability_24h * 100,
                    2
                ),

            "risk_48h":
                round(
                    probability_48h * 100,
                    2
                ),

            "status_24h":
                status_24h,

            "status_48h":
                status_48h,

            "prediction_24h":
                int(
                    probability_24h >= 0.50
                ),

            "prediction_48h":
                int(
                    probability_48h >= 0.50
                ),

            "saved":
                True

        }


        print()
        print(
            "Prediction completed successfully."
        )

        print(
            response
        )

        print("=" * 70)


        return jsonify(
            response
        )


    except ValueError as error:

        print()
        print(
            "INPUT ERROR:"
        )

        print(error)


        return jsonify({

            "error":
                f"Prediction inputs must be numeric: {error}"

        }), 400


    except Exception as error:

        print()
        print(
            "PREDICTION ERROR:"
        )

        print(
            type(error).__name__
        )

        print(
            str(error)
        )

        traceback.print_exc()


        return jsonify({

            "error":
                str(error),

            "type":
                type(error).__name__

        }), 500


# ============================================================
# GET PREDICTION HISTORY
# ============================================================

@app.get("/api/predictions")
def get_predictions():

    connection = None


    try:

        limit = request.args.get(
            "limit",
            default=50,
            type=int
        )


        # Prevent unreasonable requests
        limit = max(
            1,
            min(
                limit,
                200
            )
        )


        connection = get_db()


        rows = connection.execute(
            """
            SELECT *

            FROM predictions

            ORDER BY id DESC

            LIMIT ?
            """,

            (limit,)

        ).fetchall()


        predictions = []

        for row in rows:

            predictions.append(
                dict(row)
            )


        print()
        print(
            f"History requested: "
            f"{len(predictions)} records"
        )


        return jsonify({

            "success":
                True,

            "count":
                len(predictions),

            "predictions":
                predictions

        })


    except Exception as error:

        print()
        print(
            "HISTORY ERROR:"
        )

        print(error)

        traceback.print_exc()


        return jsonify({

            "error":
                str(error)

        }), 500


    finally:

        if connection is not None:

            connection.close()


# ============================================================
# GET ONE PREDICTION
# ============================================================

@app.get(
    "/api/predictions/<int:prediction_id>"
)
def get_prediction(
    prediction_id
):

    connection = None


    try:

        connection = get_db()


        row = connection.execute(
            """
            SELECT *

            FROM predictions

            WHERE id = ?
            """,

            (prediction_id,)

        ).fetchone()


        if row is None:

            return jsonify({

                "error":
                    "Prediction not found",

                "prediction_id":
                    prediction_id

            }), 404


        return jsonify(
            dict(row)
        )


    except Exception as error:

        print(
            "SINGLE PREDICTION ERROR:"
        )

        print(error)


        return jsonify({

            "error":
                str(error)

        }), 500


    finally:

        if connection is not None:

            connection.close()


# ============================================================
# DELETE ALL HISTORY
# ============================================================

@app.delete("/api/predictions")
def delete_predictions():

    connection = None


    try:

        connection = get_db()


        cursor = connection.cursor()


        cursor.execute(
            "DELETE FROM predictions"
        )


        deleted_count = cursor.rowcount


        connection.commit()


        return jsonify({

            "success":
                True,

            "deleted":
                deleted_count,

            "message":
                "Prediction history cleared."

        })


    except Exception as error:

        print(
            "DELETE HISTORY ERROR:"
        )

        print(error)


        return jsonify({

            "error":
                str(error)

        }), 500


    finally:

        if connection is not None:

            connection.close()


# ============================================================
# DATABASE STATISTICS
# ============================================================

@app.get("/api/predictions/stats")
def prediction_stats():

    connection = None


    try:

        connection = get_db()


        total = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM predictions
            """
        ).fetchone()["total"]


        critical_24h = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM predictions
            WHERE status_24h = 'CRITICAL'
            """
        ).fetchone()["total"]


        high_24h = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM predictions
            WHERE status_24h = 'HIGH'
            """
        ).fetchone()["total"]


        moderate_24h = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM predictions
            WHERE status_24h = 'MODERATE'
            """
        ).fetchone()["total"]


        low_24h = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM predictions
            WHERE status_24h = 'LOW'
            """
        ).fetchone()["total"]


        return jsonify({

            "success":
                True,

            "total_predictions":
                total,

            "risk_distribution_24h": {

                "critical":
                    critical_24h,

                "high":
                    high_24h,

                "moderate":
                    moderate_24h,

                "low":
                    low_24h

            }

        })


    except Exception as error:

        print(
            "STATS ERROR:"
        )

        print(error)


        return jsonify({

            "error":
                str(error)

        }), 500


    finally:

        if connection is not None:

            connection.close()


# ============================================================
# API TEST
# ============================================================

@app.get("/api/test")
def api_test():

    return jsonify({

        "success":
            True,

        "message":
            "WaterGuard API is working.",

        "models_loaded":
            MODELS_LOADED,

        "database_ready":
            DATABASE_READY,

        "features":
            FEATURES

    })


# ============================================================
# 404 ERROR
# ============================================================

@app.errorhandler(404)
def page_not_found(error):

    return jsonify({

        "success":
            False,

        "error":
            "API endpoint not found",

        "message":
            "The requested endpoint does not exist."

    }), 404


# ============================================================
# 500 ERROR
# ============================================================

@app.errorhandler(500)
def internal_server_error(error):

    return jsonify({

        "success":
            False,

        "error":
            "Internal server error",

        "message":
            "WaterGuard encountered an unexpected error."

    }), 500


# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":

    print()
    print("=" * 70)
    print("WATERGUARD SERVER")
    print("=" * 70)

    print(
        "24-hour model:",
        "LOADED"
        if MODEL_24H is not None
        else "FAILED"
    )

    print(
        "48-hour model:",
        "LOADED"
        if MODEL_48H is not None
        else "FAILED"
    )

    print(
        "Database:",
        "READY"
        if DATABASE_READY
        else "FAILED"
    )

    print(
        "Features:",
        len(FEATURES)
    )

    print(
        "API:",
        "http://127.0.0.1:5000"
    )

    print(
        "Health:",
        "http://127.0.0.1:5000/api/health"
    )

    print(
        "Test:",
        "http://127.0.0.1:5000/api/test"
    )

    print(
        "History:",
        "http://127.0.0.1:5000/api/predictions"
    )

    print("=" * 70)
    print()


    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )