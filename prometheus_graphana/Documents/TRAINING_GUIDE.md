# Training Guide - Grafana & Prometheus Demo

## Quick Reference for Trainers

### Pre-Training Setup Checklist

- [ ] Install Node.js dependencies: `npm install`
- [ ] Start Node.js application: `npm start`
- [ ] Verify application is running: http://localhost:3001/health
- [ ] Update Prometheus configuration to scrape the app
- [ ] Restart Prometheus
- [ ] Verify Prometheus is scraping: http://localhost:9090/targets
- [ ] Open Grafana: http://localhost:3000
- [ ] Import the dashboard (if not auto-provisioned)
- [ ] Verify dashboard is showing data

### Training Flow (45-60 minutes)

#### Part 1: Introduction to the Demo App (5 min)

**Talking Points:**
- This is a Node.js application simulating SMS callback events
- It generates 4 types of status: sent, delivered, read, failed
- Logs are written to files AND exposed as Prometheus metrics
- We'll use this to learn how to monitor applications in production

**Demo:**
```bash
# Show the app running
curl http://localhost:3001/health

# Show current stats
curl http://localhost:3001/stats

# Show logs being generated
tail -f logs/sms-callbacks.log
```

#### Part 2: Understanding Logs (5 min)

**Talking Points:**
- Logs are written in JSON format for easy parsing
- Each log entry contains: message_id, phone_number, status, timestamp
- Failed messages include error_code and error_message

**Demo:**
```bash
# Show log structure
cat logs/sms-callbacks.log | jq '.' | head -20

# Filter by status
cat logs/sms-callbacks.log | jq 'select(.status=="failed")'

# Count by status using logs
cat logs/sms-callbacks.log | jq -r '.status' | sort | uniq -c
```

#### Part 3: Prometheus Metrics (15 min)

**Talking Points:**
- Prometheus is a time-series database
- It "scrapes" metrics from applications via HTTP
- Metrics are exposed at /metrics endpoint
- We define custom metrics in our application

**Demo:**
```bash
# Show raw metrics
curl http://localhost:3001/metrics

# Point out different metric types:
# - Counter: sms_callback_total (only goes up)
# - Gauge: sms_callback_count_by_status (can go up or down)
# - Histogram: sms_processing_duration_seconds (distributions)
```

**Open Prometheus UI** (http://localhost:9090):

1. Show Targets page (Status → Targets)
   - Explain scrape interval
   - Show target health

2. Run PromQL queries in the Expression Browser:

```promql
# Basic queries
sms_callback_total

# Filter by label
sms_callback_total{status="failed"}

# Rate of change (per minute)
rate(sms_callback_total[1m])

# Sum across all statuses
sum(rate(sms_callback_total[1m]))

# Group by status
sum by (status) (rate(sms_callback_total[1m]))

# Calculate percentage failed
(
  sum(rate(sms_callback_total{status="failed"}[5m]))
  /
  sum(rate(sms_callback_total[5m]))
) * 100

# 95th percentile processing time
histogram_quantile(0.95,
  rate(sms_processing_duration_seconds_bucket[5m])
)
```

3. Show Graph view vs Table view

#### Part 4: Grafana Dashboards (15 min)

**Open Grafana** (http://localhost:3000):

1. **Navigate to the Dashboard**
   - Show the dashboard list
   - Open "SMS Callback Monitoring Dashboard"

2. **Explain Each Panel:**

   **Panel 1: SMS Callback Rate**
   - Shows rate per minute for each status
   - Uses `rate()` function
   - Time series visualization

   **Panel 2: Current Count Gauge**
   - Shows current counts using gauge visualization
   - Uses `sms_callback_count_by_status` metric

   **Panel 3: Pie Chart**
   - Distribution of callbacks by status
   - Good for showing proportions

   **Panel 4: Total Count Stat**
   - Single number showing total callbacks
   - Uses `sum()` aggregation

   **Panel 5: Last 5 Minutes Bar Chart**
   - Recent activity with stacked bars
   - Uses `increase()` function

   **Panel 6: Processing Duration**
   - Performance metric showing p95 latency
   - Uses histogram quantile

3. **Demonstrate Dashboard Features:**
   - Time range selector (top right)
   - Refresh rate (top right)
   - Auto-refresh toggle
   - Zoom in on time series
   - Panel inspector (View → Query Inspector)

4. **Edit a Panel:**
   - Click panel title → Edit
   - Show the query
   - Show visualization options
   - Show thresholds and colors
   - Make a simple change (e.g., change color)
   - Apply and save

5. **Create a New Panel (Live Demo):**
   - Add Panel → Add Visualization
   - Select Prometheus data source
   - Enter query: `sum(sms_callback_total{status="failed"})`
   - Choose Stat visualization
   - Set title: "Total Failed Messages"
   - Set color threshold: green (0), red (100)
   - Apply

#### Part 5: Practical Scenarios (10 min)

**Scenario 1: High Failure Rate Alert**

"Let's say we want to know if failure rate exceeds 25%"

```promql
(
  sum(rate(sms_callback_total{status="failed"}[5m]))
  /
  sum(rate(sms_callback_total[5m]))
) * 100 > 25
```

Create an alert panel with this query.

**Scenario 2: Generate High Load**

```bash
# Terminal 1: Generate faster
LOG_INTERVAL=500 npm start

# Terminal 2: Manually trigger failures
for i in {1..50}; do
  curl -X POST http://localhost:3001/callback \
    -H "Content-Type: application/json" \
    -d '{"status": "failed"}'
  sleep 0.1
done
```

Watch the dashboard update in real-time!

**Scenario 3: Slow Processing**

Show how to identify performance issues using the processing duration histogram.

#### Part 6: Q&A and Advanced Topics (10 min)

**Common Questions:**

Q: How often should Prometheus scrape?
A: Depends on your needs. 10-30 seconds is common. More frequent = more storage.

Q: How long is data retained?
A: Default is 15 days. Configurable with `--storage.tsdb.retention.time`

Q: Can I send data to Prometheus instead of scraping?
A: Yes, using Pushgateway, but scraping is preferred for most use cases.

Q: What if my app restarts?
A: Counters reset to 0. Use `rate()` or `increase()` which handle this.

**Advanced Topics to Mention:**

- Alertmanager for notifications
- Recording rules for pre-computing expensive queries
- Federation for scaling Prometheus
- Long-term storage with Thanos or Cortex
- Alternative: Loki for log aggregation (like Prometheus for logs)

### Post-Training

**Give Attendees:**
- The GitHub repo or zip file with all code
- README.md for reference
- Encourage them to modify the app and add their own metrics

**Follow-up Exercise Ideas:**
1. Add a new status type (e.g., "pending")
2. Track additional metrics (e.g., message size, retry count)
3. Create alerts in Grafana
4. Add a new dashboard panel
5. Integrate with Alertmanager

### Troubleshooting During Training

**App not generating logs:**
```bash
# Check if running
ps aux | grep node

# Check port
lsof -i :3001

# Restart
pkill node && npm start
```

**Prometheus not scraping:**
```bash
# Check Prometheus config
docker exec test-prom-server-1 cat /etc/prometheus/prometheus.yml

# Check connectivity from Prometheus container
docker exec test-prom-server-1 wget -O- http://host.docker.internal:3001/metrics

# For Linux, find host IP
ip addr show docker0
```

**Dashboard shows no data:**
- Check time range (last 15 minutes)
- Verify data source is Prometheus
- Check if metrics exist in Prometheus
- Look at Query Inspector for errors

### Tips for Effective Training

1. **Start Simple:** Begin with basic queries before complex aggregations
2. **Be Visual:** Show graphs, don't just talk about them
3. **Be Interactive:** Have attendees run queries themselves
4. **Use Real Scenarios:** Relate metrics to actual production problems
5. **Encourage Experimentation:** Let attendees break things and fix them
6. **Provide Resources:** Share documentation links and cheat sheets

### Useful Links to Share

- [Prometheus Documentation](https://prometheus.io/docs/)
- [PromQL Basics](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Prometheus Best Practices](https://prometheus.io/docs/practices/)

### Metrics Cheat Sheet

| Function | Purpose | Example |
|----------|---------|---------|
| `rate()` | Per-second rate over time | `rate(requests[5m])` |
| `increase()` | Total increase over time | `increase(requests[1h])` |
| `sum()` | Add values together | `sum(requests)` |
| `avg()` | Average value | `avg(response_time)` |
| `max()` | Maximum value | `max(memory_usage)` |
| `min()` | Minimum value | `min(memory_usage)` |
| `count()` | Count time series | `count(up == 1)` |
| `by` | Group by labels | `sum by (status) (requests)` |
| `histogram_quantile()` | Calculate percentile | `histogram_quantile(0.95, rate(duration_bucket[5m]))` |

---

Good luck with your training session!
