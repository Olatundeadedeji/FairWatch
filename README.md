# FairWatch

Real-time AI fairness monitoring dashboard for healthcare. Tracks model drift, latency, data quality, and demographic disparities to support safer and more equitable model operations.

![FairWatch Dashboard](assets/fairwatch-dashboard.png)

## Stack

**Backend:** FastAPI, SQLAlchemy 2.0, JWT (bcrypt + python-jose), PostgreSQL / SQLite
**Frontend:** React 19, React Router, Recharts
**Infra:** Docker Compose

## Features

- **Model Health Dashboard**:  Accuracy, drift, P95 latency, missing rate, and prediction volume with 7/14/30-day trend charts.
- **Fairness Monitor**: Disaggregated performance by age group, gender, and insurance type with accuracy gap detection.
- **Alerts & Incidents**:  Severity-based alerts with acknowledge/resolve workflow and audit trail.
- **Auth**:  JWT-based authentication with role-based access control.

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python ../scripts/seed.py
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with `analyst@ola.ai` / `analyst123`.

### Production

```bash
cp .env.example .env
docker compose up --build
```

## Project Structure

```
backend/
  app/
    main.py              
    auth.py              
    models.py             
    schemas.py            
    database.py           
    api/
      auth_routes.py     
      dashboard_routes.py 
      fairness_routes.py  
      alert_routes.py     
frontend/
  src/
    App.jsx               
    AuthContext.jsx       
    api.js                
    pages/
      DashboardPage.jsx   
      FairnessPage.jsx    
      AlertsPage.jsx      
      LoginPage.jsx       
scripts/
  seed.py                 
```

## License

MIT
