# SMS Callback Logger - Grafana & Prometheus Training Demo

A complete demonstration application for training on Grafana and Prometheus monitoring. This application simulates SMS callback events with different statuses (sent, delivered, read, failed) and ships metrics to Prometheus for visualization in Grafana.

## Features

- **Automatic Log Generation**: Generates SMS callback logs every 5 seconds with random statuses and phone numbers
- **Multiple Status Types**: Simulates 4 status types - sent, delivered, read, failed
- **Prometheus Metrics**: Exposes metrics endpoint for Prometheus scraping
- **File Logging**: Writes structured JSON logs to the `logs/` directory
- **REST API**: Provides endpoints to manually trigger callbacks and view stats
- **Pre-configured Grafana Dashboard**: Includes a comprehensive dashboard with 6 visualization panels

## Architecture

```
┌─────────────────┐
│   Node.js App   │
│   (Port 3001)   │
│                 │
│ - Generates SMS │
│   Callbacks     │
│ - Writes Logs   │
│ - Exposes       │
│   /metrics      │
└────────┬────────┘
         │
         │ Scrapes every 10s
         │
┌────────▼────────┐
│   Prometheus    │
│   (Port 9090)   │
│                 │
│ - Stores Metrics│
│ - Time Series DB│
└────────┬────────┘
         │
         │ Queries
         │
┌────────▼────────┐
│    Grafana      │
│   (Port 3000)   │
│                 │
│ - Visualizes    │
│ - Dashboards    │
└─────────────────┘
```

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Docker and Docker Compose (for Prometheus & Grafana)

## Quick Start

### Step 1: Install Node.js Dependencies

```bash
npm install
```

### Step 2: Start the Node.js Application

```bash
npm start
```

docker compose up -d
docker run -d -p 3000:3000 --name=grafana grafana/grafana-oss

The application will start on port 3001 and begin generating SMS callbacks automatically.

You should see output like:
```
========================================
SMS Callback Logger started!
========================================
Server running on: http://localhost:3001
Metrics endpoint: http://localhost:3001/metrics
Health check: http://localhost:3001/health
Stats: http://localhost:3001/stats
Logs directory: /path/to/logs
========================================
```

### Step 3: Configure Prometheus to Scrape the Application

Since you already have Prometheus running in Docker, you need to update its configuration:

#### Option A: Update your existing Prometheus container

1. Stop your current Prometheus container:
```bash
docker stop test-prom-server-1
```

2. Copy the prometheus.yml from this directory to your Prometheus configuration location

3. Update the `prometheus.yml` to include the scrape configuration:
```yaml
scrape_configs:
  - job_name: 'sms-callback-logger'
    scrape_interval: 10s
    static_configs:
      - targets: ['host.docker.internal:3001']  # For Docker on Mac/Windows
        # OR use ['172.17.0.1:3001'] for Docker on Linux
```

4. Restart Prometheus:
```bash
docker start test-prom-server-1
```

#### Option B: Use the provided docker-compose.yml

If you want to start fresh with the provided configuration:

```bash
# Stop existing containers
docker stop grafana test-prom-server-1

# Start with docker-compose
docker-compose up -d
```

### Step 4: Verify Prometheus is Scraping

1. Open Prometheus at http://localhost:9090
2. Go to Status → Targets
3. You should see the `sms-callback-logger` target with status "UP"

### Step 5: Import the Grafana Dashboard

1. Open Grafana at http://localhost:3000
2. Login (default: admin/admin)
3. If using docker-compose from this project, the dashboard will be auto-provisioned
4. Otherwise, manually import:
   - Go to Dashboards → Import
   - Upload the file: `grafana-dashboards/sms-callback-dashboard.json`
   - Select Prometheus as the data source
   - Click Import

### Step 6: View the Dashboard

Navigate to the "SMS Callback Monitoring Dashboard" to see:

1. **SMS Callback Rate by Status** - Real-time rate of callbacks per minute
2. **Current Count by Status** - Gauge showing current counts
3. **Total SMS Callbacks by Status** - Pie chart distribution
4. **Total SMS Callbacks** - Overall count stat
5. **SMS Callbacks (Last 5 min)** - Bar chart of recent activity
6. **SMS Processing Duration** - Performance metrics by status

## API Endpoints

### Health Check
```bash
curl http://localhost:3001/health
```

### View Stats
```bash
curl http://localhost:3001/stats
```

### Prometheus Metrics
```bash
curl http://localhost:3001/metrics
```

### Manually Trigger a Callback
```bash
# Random status and phone number
curl -X POST http://localhost:3001/callback \
  -H "Content-Type: application/json" \
  -d '{}'

# Specific status
curl -X POST http://localhost:3001/callback \
  -H "Content-Type: application/json" \
  -d '{"status": "delivered"}'

# Specific status and phone number
curl -X POST http://localhost:3001/callback \
  -H "Content-Type: application/json" \
  -d '{
    "status": "failed",
    "display_phone_number": "+15551234567"
  }'
```

## Available Metrics

The application exposes the following custom Prometheus metrics:

| Metric Name | Type | Description | Labels |
|-------------|------|-------------|--------|
| `sms_callback_total` | Counter | Total number of SMS callbacks received | `status` |
| `sms_callback_count_by_status` | Gauge | Current count of SMS callbacks by status | `status` |
| `sms_processing_duration_seconds` | Histogram | Duration of SMS callback processing | `status` |

## Log Format

Logs are written to `logs/sms-callbacks.log` in JSON format:

```json
{
  "level": "info",
  "message": "SMS Callback received",
  "message_id": "MSG-abc123xyz",
  "display_phone_number": "+15551234567",
  "status": "delivered",
  "timestamp": "2024-01-15T10:30:45.123Z",
  "webhook_url": "https://api.example.com/callbacks/MSG-abc123xyz",
  "webhook_url": "https://api.example.com/callbacks/MSG-abc123xyz",
  "error_code": null,
  "error_message": null
}
```

## Configuration

You can customize the application behavior using environment variables:

```bash
# Change the port
PORT=8080 npm start

# Change log generation interval (in milliseconds)
LOG_INTERVAL=2000 npm start  # Generate every 2 seconds

# Combine both
PORT=8080 LOG_INTERVAL=10000 npm start
```

## Training Demonstration Flow

### 1. Introduction (5 minutes)
- Explain the architecture
- Show the application generating logs
- Open the logs directory and tail the log file

### 2. Prometheus Basics (10 minutes)
- Open Prometheus UI (http://localhost:9090)
- Show the targets being scraped
- Demonstrate PromQL queries:
  - `sms_callback_total` - Total callbacks
  - `rate(sms_callback_total[1m])` - Rate per minute
  - `sum by (status) (sms_callback_total)` - Group by status
  - `histogram_quantile(0.95, rate(sms_processing_duration_seconds_bucket[5m]))` - 95th percentile

### 3. Grafana Visualization (15 minutes)
- Open Grafana (http://localhost:3000)
- Walk through the pre-built dashboard
- Show how to edit panels
- Demonstrate creating a new panel
- Explain different visualization types

### 4. Alerts (Optional - 10 minutes)
- Show how to create alerts based on metrics
- Example: Alert when failed count exceeds threshold

## Troubleshooting

### Application not generating logs
- Check if the application is running: `curl http://localhost:3001/health`
- Check console output for errors
- Verify the logs directory was created

### Prometheus not scraping
- Check Prometheus targets: http://localhost:9090/targets
- Verify the application is accessible: `curl http://localhost:3001/metrics`
- For Docker on Linux, try using `172.17.0.1:3001` instead of `host.docker.internal:3001`

### Grafana dashboard shows "No Data"
- Verify Prometheus data source is configured correctly
- Check if metrics are available in Prometheus
- Verify the time range in Grafana (default: Last 15 minutes)

### Finding the Docker host IP on Linux
```bash
# Get the Docker bridge IP
ip addr show docker0 | grep "inet " | awk '{print $2}' | cut -d/ -f1

# Or use this in prometheus.yml:
# - targets: ['172.17.0.1:3001']
```

## Stopping the Demo

```bash
# Stop the Node.js application (Ctrl+C)

# Stop Docker containers
docker-compose down

# Or if using existing containers:
docker stop grafana test-prom-server-1
```

## Advanced Usage

### View logs in real-time
```bash
tail -f logs/sms-callbacks.log | jq
```

### Generate high load
```bash
# Run multiple instances or decrease the interval
LOG_INTERVAL=100 npm start  # Generate every 100ms
```

### Export Grafana Dashboard
```bash
# From Grafana UI:
# 1. Open the dashboard
# 2. Click the share icon
# 3. Export → Save to file
```

## Files Structure

```
.
├── app.js                          # Main Node.js application
├── package.json                    # Node.js dependencies
├── prometheus.yml                  # Prometheus configuration
├── docker-compose.yml              # Docker Compose for Prometheus & Grafana
├── grafana-datasources/            # Grafana datasource provisioning
│   └── prometheus.yml
├── grafana-dashboards/             # Grafana dashboard provisioning
│   ├── dashboard.yml
│   └── sms-callback-dashboard.json
├── logs/                           # Generated log files (auto-created)
│   └── sms-callbacks.log
└── README.md                       # This file
```

## License

MIT License - Feel free to use this for training and educational purposes.

## Support

For issues or questions, please check the console output and logs for error messages.
