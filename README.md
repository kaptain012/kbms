# NSE KBMS prototype

Demonstration prototype of an IT knowledge base management system in three stages:
governed knowledge, a grounded AI assistant, and SOC and incident intelligence.
All data is synthetic and every integration is simulated. It is not an NSE production system.

## Run

```sh
bun install
bun run dev      # http://localhost:8080
bun run test
```

## Structure

- `src/routes` pages: Dashboard, Knowledge Library, Approvals, AI Assistant, SOC Dashboard, Incidents, Administration, Roadmap
- `src/store` in-app mock backend (resets on reload); every action writes an audit entry
- `src/auth`, `src/lib/workflow.ts` roles, clearance and approval rules
- `src/services` simulated assistant retrieval and alert investigation
- `src/mocks` synthetic articles, incidents, alerts and users
- `backend` optional FastAPI server for local use, with the same rules (see `backend/README.md`)

Switch roles from the top bar to see how access changes.
