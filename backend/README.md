# NSE KBMS demo API (local use)

A small FastAPI server that applies the same rules as the web prototype: role checks,
library clearance, the approval workflow, the read-only assistant and analyst-approved
ticket drafting. Synthetic data, held in memory, no production connections.

```sh
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # docs at http://localhost:8000/docs
pytest
```

The role is sent in the `X-Demo-Role` header for the demo. Production must replace it
with a validated Microsoft Entra ID token. To point the web app at this server, set
`VITE_API_BASE_URL=http://localhost:8000` and call `request()` in `src/services/api/client.ts`.
