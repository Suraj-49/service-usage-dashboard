# Service Usage Dashboard

A full-stack dashboard for exploring daily request volume, errors, latency, and cost across application services.

## Overview

The project reads the supplied JSON usage dataset through an Express API and displays filtered metrics in a React dashboard. It is intended as a small local development project and uses the JSON file directly rather than a database.

## Technology stack

- React and Vite for the frontend
- Node.js and Express for the backend API
- Recharts for charts
- Lucide React for interface icons

## Dashboard features

- Summary cards for total requests, error rate, average p95 latency, and total cost
- Filters for service, region, start date, and end date
- Daily request and error trend charts
- Request volume comparison by service
- A table of daily service usage records
- Data-quality warnings, plus loading, error, and empty states

The dashboard requests records and summary values from the backend. Charts are based on the filtered API records, and summary metrics come from the matching filtered summary response.

## Dataset and data-quality handling

The source file is `data/service-usage.json`. It is a JSON array of daily service usage records with these fields:

| Field | Description |
| --- | --- |
| `date` | Usage date in `YYYY-MM-DD` format |
| `service` | Service name |
| `region` | Deployment region |
| `requests` | Request count |
| `errors` | Error count |
| `p95_ms` | P95 latency in milliseconds; may be `null` |
| `cost_usd` | Cost in US dollars |

The supplied file contains 241 records. Backend processing removes exact duplicate records in memory and leaves the original JSON unchanged. Service names are normalized for grouping and filtering while their source spelling is retained. Null latency values are omitted from latency averages, and negative costs are omitted from cost totals and reported as data-quality issues. The suspicious October 19 `Payments-API` record is flagged but is not reassigned to another service.

## API

The backend listens on port 3001 and provides:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/metadata` | Available services and regions, date range, and source/processed record counts |
| `GET /api/usage` | Usage records, with optional filters |
| `GET /api/usage/summary` | Summary metrics and data-quality issues for the filtered records |

Both usage endpoints support these query filters:

- `service` — service name; matching is case-insensitive after normalization
- `region` — region name
- `from` — inclusive start date in `YYYY-MM-DD` format
- `to` — inclusive end date in `YYYY-MM-DD` format

Example:

```text
http://localhost:3001/api/usage?service=payments-api&region=ap-south-1&from=2026-10-01&to=2026-10-30
```

## Requirements and installation

Install Node.js with npm before starting the project.

### Windows PowerShell

From the project root:

```powershell
npm install
npm install --prefix frontend
```

### Other npm shells

From the project root:

```sh
npm install
npm --prefix frontend install
```

The two install commands install the root backend/development dependencies and the frontend dependencies, respectively.

## Run locally

Start both the Express backend and Vite frontend with one command from the project root:

```sh
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:3001](http://localhost:3001)

Vite may select another port if 5173 is already in use. Its development server proxies `/api` requests to the backend on port 3001.

To run only the backend:

```sh
npm start
```

## Project structure

```text
.
├── backend/
│   ├── dataProcessor.js
│   ├── routes/
│   │   └── usage.js
│   └── server.js
├── data/
│   └── service-usage.json
├── frontend/
│   ├── src/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── package-lock.json
├── package.json
└── README.md
```

The root and frontend folders each have a `package-lock.json` to keep dependency installs reproducible.

## Limitations and possible improvements

- Usage data is loaded from a local JSON file; there is no database or data ingestion pipeline.
- The API and dashboard are intended for local development and do not include authentication.
- The dataset contains daily aggregates, so finer-grained time analysis is unavailable.
- The average p95 latency is an arithmetic average of available daily p95 values, not a request-weighted percentile across all traffic.
- Future improvements could include database storage, configurable alert thresholds, automated data validation, and authentication for a deployed environment.
