# InsightFlow AI

**Retail analytics and demand planning from sales data.**

InsightFlow AI turns a sales CSV into a retail dashboard, product-level demand forecasts, and promotion comparisons. It gives retail teams a way to review what sold, plan for the next period, and ask questions about their own sales figures.

[Run locally](#run-locally) · [Engineering highlights](#engineering-highlights) · [Synthetic demo dataset](ml/data/raw_data/retail_sales_synthetic.csv)

![InsightFlow AI sales dashboard with revenue and units sold, a monthly revenue chart, and category performance](docs/screenshots/dashboard.png)

*The screenshots show the running app using the included synthetic retail dataset.*

## Product walkthrough

### Forecast demand

Generate a 7- or 30-day forecast for the active dataset. Review total projected units, peak demand day, and demand by product, date, and store.

![Demand forecast with a seven-day horizon, forecast KPIs, and the per-product summary](docs/screenshots/forecast.png)

### Compare a promotion

Set a product, discount, and date range, then compare the scenario against a saved baseline. Each run records the dataset used so a comparison can be reproduced from the same sales history.

![Scenario comparison with baseline and promotion projections, unit changes, and a daily demand chart](docs/screenshots/promotion-scenario.png)

### Ask about sales performance

The AI Advisor uses aggregate figures from the active dataset to answer questions about revenue, units sold, categories, and top products.

![AI Advisor answering a sales performance question from the synthetic dataset](docs/screenshots/ai-advisor.png)

## Engineering highlights

| Area | Implementation |
| --- | --- |
| Application | **React, Vite, Tailwind CSS, and Recharts** for the dashboard, charts, and planning screens |
| API and storage | **FastAPI, Pandas, and MongoDB** for CSV validation, sales aggregation, and user-scoped persistence |
| Demand model | **XGBoost** with calendar, holiday, weather, promotion, lag, and rolling-demand features |
| AI Advisor | **Groq** called from the backend with aggregate sales context |
| Verification | **pytest and Playwright** for API behavior, forecast regression checks, and browser sign-in flows |

An uploaded CSV becomes the user’s active dataset. FastAPI validates and aggregates historical sales, loads the packaged model for inference, and persists each generated run. The browser talks to FastAPI, which handles database access, inference, and the provider key.

### Project structure

| Path | Contents |
| --- | --- |
| `frontend/` | React application and Playwright checks |
| `backend/` | FastAPI routes, dataset services, persistence, and backend tests |
| `backend/models/` | Packaged XGBoost model and feature list |
| `ml/` | Training notebooks and synthetic demo data |
| `docs/screenshots/` | Screenshots captured from the working app |

## Run locally

Install Python 3.14, Node.js 24, and MongoDB. Start MongoDB locally or use a reachable MongoDB Atlas database.

### 1. Clone and install

Use PowerShell from the directory where you want to clone the project.

```powershell
git clone https://github.com/Kannol-Rajasingham/insightflow-ai-portfolio.git
cd insightflow-ai-portfolio
Copy-Item .env.example .env
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
npm --prefix frontend ci
```

On macOS or Linux, use `cp .env.example .env`, `python3.14 -m venv .venv`, and `./.venv/bin/python` in the equivalent Python commands.

### 2. Start the application

Start the API and frontend in separate terminals from the project root.

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --reload --port 8000
```

```powershell
npm --prefix frontend run dev
```

Open [the application](http://localhost:5173) or [the API documentation](http://127.0.0.1:8000/docs).

### 3. Try the demo

1. Create an account and upload [the synthetic retail CSV](ml/data/raw_data/retail_sales_synthetic.csv) on **Datasets**.
2. Review **Overview** and **Analytics**, then generate a 7-day forecast on **Forecasting**.
3. On **Planning**, select that run as the baseline and add a promotion within its forecast date range. The sample ends on December 31, 2025, so a 7-day forecast begins January 1, 2026.
4. Configure a `GROQ_API_KEY` on the backend to try **AI Advisor**. Ask which category led sales or how many units were sold.

### CSV schema

Use a UTF-8 CSV up to 50 MiB. Forecasting requires at least 30 days of sales history.

- **Date and store** `date`, `store_id`, `store_location`, `store_size`
- **Products** `product_id`, `product_name`, `category`. The `product` column is accepted as an alias for `product_name`.
- **Sales** `units_sold`, `unit_price`, `revenue`, `promotion`, `discount_percentage`. Use `0` or `1` for the promotion flag and a discount between 0 and 100.
- **Optional** `weather_condition`

Use `YYYY-MM-DD` dates. Forecasts start on the day after the latest sale in the active dataset. Promotion comparisons are model estimates, and inventory recommendations should be checked against actual stock and lead times.

## Configuration and deployment

Copy [the example environment file](.env.example) and keep real credentials in your local or deployment environment.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI`, `MONGO_DB_NAME` | MongoDB connection and database |
| `APP_ENV`, `JWT_SECRET` | Set `APP_ENV=production` and a stable, randomly generated secret of at least 32 bytes for a deployed backend |
| `ACCESS_TOKEN_EXPIRES_MINUTES` | Session lifetime, 60 minutes by default |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional AI Advisor credentials and model. The default is `openai/gpt-oss-20b` |
| `FRONTEND_ORIGIN` | Comma-separated browser origins allowed by the API |
| `VITE_API_URL` | Backend URL supplied to the frontend build. Defaults to `http://127.0.0.1:8000` |
| `UPLOAD_DIR` | Dataset file storage. Defaults to `backend/storage/` |

For deployment, serve the frontend over HTTPS, route application paths to `index.html`, mount durable storage for uploads, and configure a proxy request size limit. Multiple backend instances need shared storage and coordinated rate limiting.

## Verify the project

```powershell
.\.venv\Scripts\python.exe -m pytest -q backend
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
```

The automated backend suite uses in-memory MongoDB and the packaged XGBoost model. The browser smoke suite checks route protection and sign-in. The portfolio screenshots were captured in Chrome with local MongoDB, the actual model, and a live Groq response on synthetic data.

The notebooks are offline experiments. Run them from `ml/data/notebooks/`. Intermediate training files are excluded from Git. The application runs using the packaged model.
