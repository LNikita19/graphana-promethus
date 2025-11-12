# Quick Start Guide

Get up and running in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Start the Application

```bash
npm start
```

The app will start on port 3001 and begin generating SMS callbacks automatically.

## Step 3: Configure Prometheus

### Option A: If Prometheus is running in Docker on Linux

1. Find your Docker host IP:
```bash
ip addr show docker0 | grep "inet " | awk '{print $2}' | cut -d/ -f1
# Usually: 172.17.0.1
```

2. Update your Prometheus config to include:
```yaml
scrape_configs:
  - job_name: 'sms-callback-logger'
    scrape_interval: 10s
    static_configs:
      - targets: ['172.17.0.1:3001']  # Use the IP from step 1
```

3. Restart Prometheus:
```bash
docker restart <prometheus-container-name>
```

### Option B: If Prometheus is running in Docker on Mac/Windows

Update prometheus.yml:
```yaml
scrape_configs:
  - job_name: 'sms-callback-logger'
    scrape_interval: 10s
    static_configs:
      - targets: ['host.docker.internal:3001']
```

### Option C: Use the provided docker-compose

```bash
docker-compose up -d
```

This will start both Prometheus and Grafana with everything pre-configured.

## Step 4: Verify Prometheus is Scraping

1. Open http://localhost:9090
2. Go to Status → Targets
3. Look for `sms-callback-logger` - status should be "UP"

## Step 5: Open Grafana Dashboard

1. Open http://localhost:3000
2. Login: admin / admin
3. Navigate to Dashboards
4. Open "SMS Callback Monitoring Dashboard"

If the dashboard isn't there:
- Go to Dashboards → Import
- Upload `grafana-dashboards/sms-callback-dashboard.json`
- Select Prometheus as data source
- Click Import

## Step 6: Watch the Magic!

You should see:
- Real-time metrics updating
- Callbacks being logged in `logs/sms-callbacks.log`
- Counts for sent, delivered, read, and failed statuses

## Useful Commands

```bash
# View logs in real-time
tail -f logs/sms-callbacks.log

# Pretty print with jq
tail -f logs/sms-callbacks.log | jq

# Check app health
curl http://localhost:3001/health

# View current stats
curl http://localhost:3001/stats

# View Prometheus metrics
curl http://localhost:3001/metrics

# Manually trigger a callback
curl -X POST http://localhost:3001/callback \
  -H "Content-Type: application/json" \
  -d '{"status": "failed"}'
```

## Troubleshooting

### Prometheus shows target as DOWN

**On Linux**, you need to use the Docker bridge IP:
```bash
# Find the IP
ip addr show docker0 | grep "inet "

# Update prometheus.yml with that IP (usually 172.17.0.1)
- targets: ['172.17.0.1:3001']
```

### Dashboard shows "No Data"

1. Check time range (top right) - set to "Last 15 minutes"
2. Verify Prometheus is scraping: http://localhost:9090/targets
3. Check if metrics exist: http://localhost:3001/metrics

### Can't access Grafana

Make sure the container is running:
```bash
docker ps | grep grafana
```

If not running:
```bash
docker start grafana
```

## Next Steps

- Read the [Training Guide](TRAINING_GUIDE.md) for detailed usage
- Read the [Callback Documentation](CALLBACK_DOCUMENTATION.md) for payload details
- Experiment with PromQL queries in Prometheus
- Create custom dashboard panels in Grafana
- Try generating high load: `LOG_INTERVAL=500 npm start`

## Need Help?

Check the full [README.md](README.md) for comprehensive documentation.
