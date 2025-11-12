#!/bin/bash

# SMS Callback Logger - Setup Script
# This script helps set up the demo environment quickly

set -e  # Exit on error

echo "========================================="
echo "SMS Callback Logger - Setup Script"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Node.js is installed
echo "Checking prerequisites..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}✓ Node.js found: $(node --version)${NC}"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm found: $(npm --version)${NC}"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}⚠ Docker is not installed${NC}"
    echo "Docker is needed for Prometheus and Grafana"
    echo "You can install it from https://docs.docker.com/get-docker/"
else
    echo -e "${GREEN}✓ Docker found: $(docker --version)${NC}"
fi

echo ""
echo "========================================="
echo "Step 1: Installing Node.js dependencies"
echo "========================================="
npm install

echo ""
echo -e "${GREEN}✓ Dependencies installed${NC}"

echo ""
echo "========================================="
echo "Step 2: Creating logs directory"
echo "========================================="
mkdir -p logs
echo -e "${GREEN}✓ Logs directory created${NC}"

echo ""
echo "========================================="
echo "Step 3: Configuration Check"
echo "========================================="

# Check if Docker containers are running
if command -v docker &> /dev/null; then
    echo "Checking for running containers..."

    if docker ps | grep -q prometheus; then
        echo -e "${GREEN}✓ Prometheus container is running${NC}"
        PROM_RUNNING=true
    else
        echo -e "${YELLOW}⚠ Prometheus container is not running${NC}"
        PROM_RUNNING=false
    fi

    if docker ps | grep -q grafana; then
        echo -e "${GREEN}✓ Grafana container is running${NC}"
        GRAFANA_RUNNING=true
    else
        echo -e "${YELLOW}⚠ Grafana container is not running${NC}"
        GRAFANA_RUNNING=false
    fi

    echo ""

    if [ "$PROM_RUNNING" = false ] || [ "$GRAFANA_RUNNING" = false ]; then
        echo "Would you like to start Prometheus and Grafana using docker-compose? (y/n)"
        read -r response
        if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
            echo "Starting containers..."
            docker-compose up -d
            echo -e "${GREEN}✓ Containers started${NC}"
            sleep 5  # Wait for containers to be ready
        fi
    fi
fi

echo ""
echo "========================================="
echo "Setup Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Start the Node.js application:"
echo "   ${GREEN}npm start${NC}"
echo ""
echo "2. Access the application:"
echo "   Application: http://localhost:3001"
echo "   Health:      http://localhost:3001/health"
echo "   Metrics:     http://localhost:3001/metrics"
echo "   Stats:       http://localhost:3001/stats"
echo ""
echo "3. Access monitoring:"
echo "   Prometheus:  http://localhost:9090"
echo "   Grafana:     http://localhost:3000 (admin/admin)"
echo ""
echo "4. Configure Prometheus to scrape the app:"
echo "   Update prometheus.yml to include the scrape config"
echo "   See README.md for detailed instructions"
echo ""
echo "5. Import the Grafana dashboard:"
echo "   Dashboard is in: grafana-dashboards/sms-callback-dashboard.json"
echo "   Or it will be auto-provisioned if using docker-compose"
echo ""
echo "========================================="
echo "For more information, see README.md"
echo "========================================="
