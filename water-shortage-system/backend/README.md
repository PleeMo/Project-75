# WaterGuard Flask API

## Setup

From this `backend` folder:

```bash
python -m pip install -r requirements.txt
python app.py
```

The API runs at `http://127.0.0.1:5000`.

Test:
- `GET /api/health`
- `GET /api/model-info`
- `POST /api/predict`

The application uses synthetic prototype data only.

## If you want to retrain the models

From the project root:

```bash
cd ml
python train_models.py
```

The script writes fresh 24-hour and 48-hour Logistic Regression pipelines using the installed scikit-learn version.
