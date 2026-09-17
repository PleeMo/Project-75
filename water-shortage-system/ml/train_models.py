from pathlib import Path
import json

import joblib
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)


# ============================================================
# PATHS
# ============================================================

ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = (
    ROOT
    / "data"
    / "synthetic_water_data_v3_early_warning.csv"
)

ML_DIR = ROOT / "ml"

MODEL_24H_PATH = (
    ML_DIR
    / "water_shortage_model_24h.pkl"
)

MODEL_48H_PATH = (
    ML_DIR
    / "water_shortage_model_48h.pkl"
)

FEATURES_PATH = (
    ML_DIR
    / "model_features.json"
)

PERFORMANCE_PATH = (
    ML_DIR
    / "model_performance.json"
)


# ============================================================
# FEATURES
# ============================================================

FEATURES = [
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
    "previous_shortage"
]


TARGET_24H = "shortage_next_24h"
TARGET_48H = "shortage_next_48h"


# ============================================================
# LOAD DATA
# ============================================================

print("=" * 60)
print("WATERGUARD MODEL TRAINING")
print("=" * 60)

print("\nLoading dataset...")

df = pd.read_csv(DATA_PATH)

print(f"Dataset rows: {len(df)}")
print(f"Dataset columns: {len(df.columns)}")


# ============================================================
# CHECK FEATURES
# ============================================================

missing_features = [
    feature
    for feature in FEATURES
    if feature not in df.columns
]

if missing_features:

    raise ValueError(
        "Missing required features: "
        + ", ".join(missing_features)
    )


# ============================================================
# CHECK TARGETS
# ============================================================

for target in [TARGET_24H, TARGET_48H]:

    if target not in df.columns:

        raise ValueError(
            f"Missing target column: {target}"
        )


# ============================================================
# PREPARE DATA
# ============================================================

X = df[FEATURES].copy()

y24 = pd.to_numeric(
    df[TARGET_24H],
    errors="coerce"
)

y48 = pd.to_numeric(
    df[TARGET_48H],
    errors="coerce"
)


# Remove rows containing invalid targets

valid24 = y24.notna()

X24 = X.loc[valid24]
y24 = y24.loc[valid24].astype(int)


valid48 = y48.notna()

X48 = X.loc[valid48]
y48 = y48.loc[valid48].astype(int)


# ============================================================
# TRAIN / TEST SPLIT
# ============================================================

print("\nCreating train/test split...")

X_train_24, X_test_24, y_train_24, y_test_24 = train_test_split(
    X24,
    y24,
    test_size=0.20,
    random_state=42,
    stratify=y24
)


X_train_48, X_test_48, y_train_48, y_test_48 = train_test_split(
    X48,
    y48,
    test_size=0.20,
    random_state=42,
    stratify=y48
)


print(
    f"24h training samples: {len(X_train_24)}"
)

print(
    f"24h testing samples: {len(X_test_24)}"
)

print(
    f"48h training samples: {len(X_train_48)}"
)

print(
    f"48h testing samples: {len(X_test_48)}"
)


# ============================================================
# CREATE MODELS
# ============================================================

def create_model():

    return Pipeline([

        (
            "scaler",
            StandardScaler()
        ),

        (
            "model",
            LogisticRegression(
                max_iter=1000,
                random_state=42
            )
        )

    ])


model_24h = create_model()

model_48h = create_model()


# ============================================================
# TRAIN 24-HOUR MODEL
# ============================================================

print("\nTraining 24-hour model...")

model_24h.fit(
    X_train_24,
    y_train_24
)


# ============================================================
# TRAIN 48-HOUR MODEL
# ============================================================

print("Training 48-hour model...")

model_48h.fit(
    X_train_48,
    y_train_48
)


# ============================================================
# PREDICT TEST DATA
# ============================================================

print("\nEvaluating models on unseen test data...")


pred24 = model_24h.predict(
    X_test_24
)

pred48 = model_48h.predict(
    X_test_48
)


# ============================================================
# METRIC FUNCTION
# ============================================================

def calculate_metrics(y_true, predictions):

    accuracy = accuracy_score(
        y_true,
        predictions
    )

    precision = precision_score(
        y_true,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y_true,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y_true,
        predictions,
        zero_division=0
    )

    matrix = confusion_matrix(
        y_true,
        predictions,
        labels=[0, 1]
    )


    return {

        "accuracy": round(
            float(accuracy) * 100,
            2
        ),

        "precision": round(
            float(precision) * 100,
            2
        ),

        "recall": round(
            float(recall) * 100,
            2
        ),

        "f1_score": round(
            float(f1) * 100,
            2
        ),

        "confusion_matrix": matrix.tolist()

    }


# ============================================================
# CALCULATE PERFORMANCE
# ============================================================

performance_24h = calculate_metrics(
    y_test_24,
    pred24
)

performance_48h = calculate_metrics(
    y_test_48,
    pred48
)


# ============================================================
# SAVE PERFORMANCE
# ============================================================

performance = {

    "evaluation_method": "80/20 stratified train-test split",

    "random_state": 42,

    "test_size": 0.20,

    "dataset": {

        "type": "synthetic",

        "total_rows": len(df)

    },

    "model_24h": {

        "model": "Logistic Regression",

        "forecast": "24 hours",

        "training_samples": len(X_train_24),

        "testing_samples": len(X_test_24),

        **performance_24h

    },

    "model_48h": {

        "model": "Logistic Regression",

        "forecast": "48 hours",

        "training_samples": len(X_train_48),

        "testing_samples": len(X_test_48),

        **performance_48h

    }

}


with open(
    PERFORMANCE_PATH,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        performance,
        file,
        indent=4
    )


# ============================================================
# SAVE MODELS
# ============================================================

joblib.dump(
    model_24h,
    MODEL_24H_PATH
)

joblib.dump(
    model_48h,
    MODEL_48H_PATH
)


# ============================================================
# SAVE FEATURES
# ============================================================

with open(
    FEATURES_PATH,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        {
            "features": FEATURES
        },
        file,
        indent=4
    )


# ============================================================
# DISPLAY RESULTS
# ============================================================

print("\n" + "=" * 60)

print("MODEL TRAINING COMPLETE")

print("=" * 60)

print("\n24-HOUR MODEL")
print("-" * 60)

print(
    f"Accuracy : "
    f"{performance_24h['accuracy']}%"
)

print(
    f"Precision: "
    f"{performance_24h['precision']}%"
)

print(
    f"Recall   : "
    f"{performance_24h['recall']}%"
)

print(
    f"F1 Score : "
    f"{performance_24h['f1_score']}%"
)

print(
    "Confusion Matrix:"
)

print(
    performance_24h["confusion_matrix"]
)


print("\n48-HOUR MODEL")
print("-" * 60)

print(
    f"Accuracy : "
    f"{performance_48h['accuracy']}%"
)

print(
    f"Precision: "
    f"{performance_48h['precision']}%"
)

print(
    f"Recall   : "
    f"{performance_48h['recall']}%"
)

print(
    f"F1 Score : "
    f"{performance_48h['f1_score']}%"
)

print(
    "Confusion Matrix:"
)

print(
    performance_48h["confusion_matrix"]
)


print("\nFiles saved:")

print(
    MODEL_24H_PATH
)

print(
    MODEL_48H_PATH
)

print(
    PERFORMANCE_PATH
)

print("\n" + "=" * 60)