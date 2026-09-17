# WaterGuard — Water Shortage Early-Warning System

A graduation-project prototype that estimates water-shortage risk 24 and 48 hours ahead from supply, demand and environmental indicators.

> **Important:** all included observations are synthetic/simulated prototype data. They are not actual Rwanda/WASAC operational measurements.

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

This is a graduation-project prototype. A real deployment would require validated utility data, calibrated sensors, weather data, security controls, monitoring, and operational approval.
