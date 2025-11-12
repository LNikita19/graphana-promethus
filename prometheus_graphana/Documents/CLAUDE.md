# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a training/demo application for Grafana and Prometheus monitoring. It simulates SMS/WhatsApp callback events and exposes metrics for visualization. The system consists of:

1. **Node.js Application** (port 3001) - Generates simulated callback logs and exposes Prometheus metrics
2. **Prometheus** (port 9090) - Scrapes metrics from the Node.js app every 10s
3. **Grafana** (port 3000) - Visualizes metrics through pre-configured dashboards

The application automatically generates random SMS callbacks every 5 seconds with statuses: `sent`, `delivered`, `read`, `failed`.

## Running the Application

### Start the Node.js app:
```bash
npm install
npm start
```

The app will start on http://localhost:3001 and begin generating callbacks automatically.

### Start Prometheus and Grafana via Docker:
```bash
docker-compose up -d
```

This starts both services with pre-configured settings:
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 (credentials: admin/admin)

### Stop the stack:
```bash
docker-compose down
```

## Important Configuration Details

### Prometheus Configuration

The `prometheus.yml` file configures Prometheus to scrape the Node.js app. Key points:

- **Job name**: `whatsapp-callback-logger` (note: may be referenced as `sms-callback-logger` in some docs)
- **Scrape interval**: 10s
- **Target**: Uses `host.docker.internal:3001` for Docker on Mac/Windows
- **Linux Docker**: Must use `172.17.0.1:3001` instead (Docker bridge IP)

To find the Docker bridge IP on Linux:
```bash
ip addr show docker0 | grep "inet " | awk '{print $2}' | cut -d/ -f1
```

### Grafana Auto-Provisioning

Grafana automatically loads:
- **Datasource**: Configured via `grafana-datasources/prometheus.yml` - points to `http://prometheus:9090`
- **Dashboards**: Loaded from `grafana-dashboards/` directory via `dashboard.yml` provisioning config

## Available Metrics

The Node.js app exposes these custom Prometheus metrics at `/metrics`:

| Metric Name | Type | Labels | Description |
|-------------|------|--------|-------------|
| `whatsapp_callback_total` | Counter | `status` | Total callbacks received |
| `whatsapp_callback_count_by_status` | Gauge | `status` | Current count by status |
| `whatsapp_processing_duration_seconds` | Histogram | `status` | Processing duration (buckets: 0.1, 0.5, 1, 2, 5s) |

Additionally, default Node.js metrics (CPU, memory, etc.) are exposed via `prom-client`.

## API Endpoints

- `GET /health` - Health check with uptime and current counts
- `GET /stats` - Current status counts
- `GET /metrics` - Prometheus metrics endpoint
- `POST /callback` - Manually trigger a callback (accepts optional `status` and `display_phone_number` in JSON body)

## Environment Variables

- `PORT` - Application port (default: 3001)
- `LOG_INTERVAL` - Milliseconds between auto-generated callbacks (default: 5000)

Example:
```bash
PORT=8080 LOG_INTERVAL=2000 npm start
```

## Architecture Notes

### Log Storage
- Logs are written to `logs/whatsapp-callbacks.log` in JSON format
- Uses Winston with file rotation (5MB max, 5 files)
- Also outputs to console with colorization

### Metrics Flow
```
Node.js App (3001) → Prometheus (9090) → Grafana (3000)
     ↓
  logs/ directory
```

### Docker Networking
- Grafana and Prometheus communicate via Docker network using service names
- The Node.js app runs on the host, so Prometheus uses `host.docker.internal` (Mac/Windows) or `172.17.0.1` (Linux) to reach it
- `docker-compose.yml` includes `extra_hosts` configuration for `host.docker.internal` mapping

## Modifying Prometheus Configuration

When updating `prometheus.yml`:
1. Edit the file
2. Restart Prometheus: `docker-compose restart prometheus`
3. Verify targets at http://localhost:9090/targets

Prometheus has `--web.enable-lifecycle` flag enabled, so you can also reload config:
```bash
curl -X POST http://localhost:9090/-/reload
```

## Modifying Grafana Dashboards

Dashboard JSON files in `grafana-dashboards/` are auto-provisioned. To update:
1. Make changes in Grafana UI
2. Export the dashboard (Share → Export → Save to file)
3. Replace the JSON file in `grafana-dashboards/`
4. Restart Grafana or wait for auto-refresh

## Common Development Tasks

### View logs in real-time:
```bash
tail -f logs/whatsapp-callbacks.log | jq
```

### Generate high load:
```bash
LOG_INTERVAL=100 npm start
```

### Check Prometheus targets:
```bash
curl http://localhost:9090/api/v1/targets
```

### Manually trigger a callback with specific status:
```bash
curl -X POST http://localhost:3001/callback \
  -H "Content-Type: application/json" \
  -d '{"status": "failed", "display_phone_number": "+15551234567"}'
```

## Troubleshooting

### Prometheus target shows DOWN
- On Linux: Verify you're using `172.17.0.1:3001` not `host.docker.internal:3001`
- Check the Node.js app is running: `curl http://localhost:3001/health`
- Check from inside Prometheus container: `docker exec prometheus wget -qO- host.docker.internal:3001/metrics`

### Grafana shows "No Data"
1. Verify Prometheus datasource is configured (Settings → Data Sources)
2. Check metrics exist in Prometheus: http://localhost:9090/graph
3. Verify time range in Grafana (top right corner)
4. Ensure the Node.js app has been running long enough to generate data

### Dashboard not appearing
- Check provisioning worked: Look at Grafana logs with `docker logs grafana`
- Verify files exist in `grafana-dashboards/` and `dashboard.yml` is correct
- Try manual import: Dashboards → Import → Upload JSON file
