#!/bin/bash
#
# Weekly automated data refresh for RHDP Feedback Dashboard
# Queries MCP database directly and regenerates dashboard analytics
#
# To install as a cron job:
#   crontab -e
#   Add this line (runs Mondays at 8:47 AM):
#   47 8 * * 1 /Users/erxu/Documents/feedback\ dashboard/weekly_refresh.sh >> /Users/erxu/Documents/feedback\ dashboard/weekly_refresh.log 2>&1
#

set -e  # Exit on error

SCRIPT_DIR="/Users/erxu/Documents/feedback dashboard"
cd "$SCRIPT_DIR"

# Progress indicator
show_progress() {
    echo "[$(date '+%H:%M:%S')] $1"
}

echo "========================================"
echo "Weekly Dashboard Data Refresh"
echo "Started: $(date)"
echo "========================================"

# Activate virtual environment
show_progress "Activating virtual environment..."
source venv/bin/activate

# Step 1: Query MCP and regenerate analytics
echo ""
show_progress "[1/2] Querying MCP database..."
python3 analyze_mcp.py

# Step 2: AI analysis of new comments (incremental)
echo ""
show_progress "[2/2] Running AI analysis on new comments..."
python3 ai_analyze_incremental.py

echo ""
echo "========================================"
echo "Weekly refresh complete!"
echo "Finished: $(date)"
echo "Dashboard: http://localhost:3000/"
echo "========================================"
