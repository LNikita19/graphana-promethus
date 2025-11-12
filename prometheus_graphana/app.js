const express = require('express');
const promClient = require('prom-client');
const winston = require('winston');
const fs = require('fs');
const path = require('path');

// Configuration
const PORT = process.env.PORT || 3001;
const LOG_DIR = path.join(__dirname, 'logs');
const LOG_INTERVAL = process.env.LOG_INTERVAL || 5000; // Generate log every 5 seconds

// Create logs directory if it doesn't exist
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// Initialize Express app
const app = express();
app.use(express.json());

// Configure Winston logger for file logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'whatsapp-callbacks.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Prometheus metrics setup
const register = new promClient.Registry();

// Add default metrics (CPU, memory, etc.)
promClient.collectDefaultMetrics({ register });

// Custom metrics
const whatsappCallbackCounter = new promClient.Counter({
  name: 'whatsapp_callback_total',
  help: 'Total number of WhatsApp callbacks received',
  labelNames: ['status'],
  registers: [register]
});

const whatsappCallbackGauge = new promClient.Gauge({
  name: 'whatsapp_callback_count_by_status',
  help: 'Current count of WhatsApp callbacks by status',
  labelNames: ['status'],
  registers: [register]
});

const whatsappProcessingDuration = new promClient.Histogram({
  name: 'whatsapp_processing_duration_seconds',
  help: 'Duration of WhatsApp callback processing',
  labelNames: ['status'],
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [register]
});

// In-memory storage for current counts (for demonstration)
const statusCounts = {
  sent: 0,
  delivered: 0,
  read: 0,
  failed: 0
};

// Possible status values
const STATUSES = ['sent', 'delivered', 'read', 'failed'];

// Helper function to generate random phone number
function generatePhoneNumber() {
  const countryCode = '+1';
  const areaCode = Math.floor(Math.random() * 900) + 100;
  const firstPart = Math.floor(Math.random() * 900) + 100;
  const secondPart = Math.floor(Math.random() * 9000) + 1000;
  return `${countryCode}${areaCode}${firstPart}${secondPart}`;
}

// Helper function to generate random message ID
function generateMessageId() {
  return 'MSG-' + Math.random().toString(36).substring(2, 15);
}

// Function to simulate WhatsApp callback
function simulateCallback() {
  const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
  const phoneNumber = generatePhoneNumber();
  const messageId = generateMessageId();
  const timestamp = new Date().toISOString();

  // Simulate processing time
  const processingStart = Date.now();
  const processingTime = Math.random() * 2; // Random processing time up to 2 seconds

  const callbackData = {
    message_id: messageId,
    display_phone_number: phoneNumber,
    status: status,
    timestamp: timestamp,
    webhook_url: `https://api.example.com/callbacks/${messageId}`,
    error_code: status === 'failed' ? Math.floor(Math.random() * 500) + 400 : null,
    error_message: status === 'failed' ? 'Delivery failed - Invalid number or network error' : null
  };

  // Log to file
  logger.info('WhatsApp Callback received', callbackData);

  // Update Prometheus metrics
  whatsappCallbackCounter.inc({ status: status });
  statusCounts[status]++;
  whatsappCallbackGauge.set({ status: status }, statusCounts[status]);

  // Record processing duration
  const duration = (Date.now() - processingStart + processingTime * 1000) / 1000;
  whatsappProcessingDuration.observe({ status: status }, duration);

  console.log(`[${timestamp}] Generated callback: ${messageId} | Phone: ${phoneNumber} | Status: ${status}`);
}

// API endpoint to manually trigger a callback
app.post('/callback', (req, res) => {
  const { status, display_phone_number } = req.body;

  const finalStatus = status && STATUSES.includes(status) ? status : STATUSES[Math.floor(Math.random() * STATUSES.length)];
  const phoneNumber = display_phone_number || generatePhoneNumber();
  const messageId = generateMessageId();
  const timestamp = new Date().toISOString();

  const callbackData = {
    message_id: messageId,
    display_phone_number: phoneNumber,
    status: finalStatus,
    timestamp: timestamp,
    webhook_url: `https://api.example.com/callbacks/${messageId}`,
    error_code: finalStatus === 'failed' ? Math.floor(Math.random() * 500) + 400 : null,
    error_message: finalStatus === 'failed' ? 'Delivery failed - Invalid number or network error' : null
  };

  logger.info('WhatsApp Callback received', callbackData);
  whatsappCallbackCounter.inc({ status: finalStatus });
  statusCounts[finalStatus]++;
  whatsappCallbackGauge.set({ status: finalStatus }, statusCounts[finalStatus]);

  res.json({ success: true, data: callbackData });
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  const metrics = await register.metrics();
  res.end(metrics);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    log_directory: LOG_DIR,
    current_counts: statusCounts
  });
});

// Stats endpoint to view current counts
app.get('/stats', (req, res) => {
  res.json({
    status_counts: statusCounts,
    total: Object.values(statusCounts).reduce((a, b) => a + b, 0)
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`WhatsApp Callback Logger started!`);
  console.log(`========================================`);
  console.log(`Server running on: http://localhost:${PORT}`);
  console.log(`Metrics endpoint: http://localhost:${PORT}/metrics`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Stats: http://localhost:${PORT}/stats`);
  console.log(`Logs directory: ${LOG_DIR}`);
  console.log(`========================================`);
  console.log(`Starting automatic callback generation every ${LOG_INTERVAL}ms...`);
  console.log(`========================================\n`);

  // Start automatic callback generation
  setInterval(simulateCallback, LOG_INTERVAL);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});
