# WaterGuard — Water Shortage Early-Warning System


WaterGuard is a machine-learning-powered early-warning and decision-support system designed to predict the risk of water shortages 24 and 48 hours in advance.

The system combines a web dashboard, a Flask-based prediction API, machine-learning models, prediction history, analytics, system monitoring, and reporting features.

> **Project type:**  Machine Learning  Project  
> **Application:** Water shortage early warning and decision support  
> **Data:** Synthetic water-resource dataset for prototype development

---

## 1. Project Overview

Water availability can change because of factors such as water consumption, inflow, rainfall, temperature, humidity, dry periods, and previous shortage conditions.

Traditional monitoring systems may show the current condition of a water source without providing an early indication of whether a shortage could occur in the near future.

WaterGuard addresses this problem by using historical and current water-related measurements to estimate the probability of a water shortage occurring within:

- **24 hours**
- **48 hours**

The results are presented through a web-based dashboard designed to help users monitor conditions, examine predictions, review historical results, and understand model performance.

---

## 2. Problem Statement

Water shortages can affect households, institutions, businesses, agriculture, and other activities that depend on reliable water supplies.

A monitoring system that only reports the current water condition may provide limited time for preparation.

There is therefore a need for a system that can analyze available water-related indicators and provide an early warning when conditions suggest an increased risk of a shortage.

WaterGuard was developed as a prototype solution for this problem.

---

## 3. Project Objectives

### Main Objective

To develop a machine-learning-based early-warning system capable of predicting the risk of water shortages 24 and 48 hours in advance.

### Specific Objectives

1. Collect and organize water-related input variables for prediction.
2. Prepare a synthetic dataset representing water-resource conditions.
3. Develop machine-learning models for 24-hour and 48-hour shortage prediction.
4. Evaluate the performance of the developed models.
5. Develop a Flask REST API for prediction and system monitoring.
6. Develop a web-based dashboard for interacting with the prediction system.
7. Store prediction results for historical analysis.
8. Provide risk classification and decision-support information.
9. Provide system health and model-status monitoring.
10. Provide analytical and reporting features for users.

---

# 4. Main Features

## 4.1 Water Shortage Prediction

Users can enter current water and environmental conditions and receive predictions for:

- 24-hour shortage risk
- 48-hour shortage risk
- Risk probability
- Risk classification

The system classifies risk into four levels:

| Probability | Risk Level |
|---|---|
| Below 30% | LOW |
| 30% – below 60% | MODERATE |
| 60% – below 80% | HIGH |
| 80% and above | CRITICAL |

---

## 4.2 Prediction History

Every successful prediction can be stored in the system database.

The history module allows users to review previous predictions and examine:

- Prediction date and time
- Input conditions
- 24-hour prediction
- 48-hour prediction
- 24-hour risk
- 48-hour risk
- Risk status

---

## 4.3 Analytics

The dashboard provides analytical information based on prediction history.

Examples include:

- Prediction counts
- Risk distribution
- Risk trends
- Recent prediction activity
- 24-hour and 48-hour risk comparisons

---

## 4.4 Model Performance

WaterGuard provides model evaluation information including:

- Accuracy
- Precision
- Recall
- F1-score
- Confusion matrix

This allows users and project evaluators to inspect how the machine-learning models performed on the evaluation data.

---

## 4.5 Alerts Center

The system can identify elevated risk levels and present them through the dashboard.

The purpose of the alert system is to make potentially important prediction results easier to notice.

---

## 4.6 System Monitoring

The system provides health information about:

- Flask API
- 24-hour model
- 48-hour model
- Database
- Model feature configuration

The system health endpoint is:

```text
GET /api/health

---

## 4.7 Reports

The reporting section provides a summary of important system information and prediction activity.

Reports can include:

- Prediction statistics
- Model information
- Number of model features
- Risk information
- System status
- Recent prediction activity

---

# 5. Machine Learning

WaterGuard uses two machine-learning models to predict water-shortage risk at different future time horizons:

- **24-hour prediction model**
- **48-hour prediction model**

Both models use a Logistic Regression classification algorithm with feature standardization.

The overall machine-learning workflow is:

```text
Synthetic Water Dataset
          │
          ▼
   Data Preparation
          │
          ▼
    Feature Selection
          │
          ▼
    Train/Test Split
          │
          ▼
    StandardScaler
          │
          ▼
   Logistic Regression
       ┌──────┴──────┐
       ▼             ▼
   24-Hour        48-Hour
    Model           Model
       │             │
       └──────┬──────┘
              ▼
       Model Evaluation
              │
              ▼
       Prediction API
       
## Project structure

```text
water-shortage-system/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── README.md
├── data/
│   └── synthetic_water_data_v3_early_warning.csv
├── docs/
│   ├── project_status.md
│   ├── v3_48h_results.csv
│   ├── v3_ablation_results.csv
│   └── v3_model_comparison.csv
├── frontend/
│   ├── app/
│   │   ├── page.js
│   │   ├── layout.js
│   │   └── globals.css
│   ├── package.json
│   └── next.config.mjs
└── ml/
    ├── model_features.json
    ├── train_models.py
    ├── water_shortage_model_24h.pkl
    └── water_shortage_model_48h.pkl
```

## Run the real app

### 1. Backend

Open a terminal:

```bash
cd water-shortage-system/backend
python -m pip install -r requirements.txt
python app.py
```

Keep this terminal open. Test `http://127.0.0.1:5000/api/health`.

### 2. Frontend

Open a second terminal:

```bash
cd water-shortage-system/frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Model compatibility

The API includes a small compatibility guard for the supplied Logistic Regression model pipelines and pins scikit-learn to 1.7.2 in `backend/requirements.txt`. If you want to regenerate the model files in your own environment, run `python ml/train_models.py` from the project root.

## Prototype disclaimer

This is a project prototype. A real deployment would require validated utility data, calibrated sensors, weather data, security controls, monitoring, and operational approval.
