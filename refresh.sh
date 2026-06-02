#!/bin/bash
#
# Quick refresh script - Query MCP and regenerate dashboard
#
# Usage:
#   ./refresh.sh    # Query MCP and regenerate analytics
#

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Progress bar function
show_progress() {
    local current=$1
    local total=$2
    local message=$3
    local width=50
    local percentage=$((current * 100 / total))
    local filled=$((width * current / total))

    printf "\r%-40s [" "$message"
    printf "%${filled}s" | tr ' ' '▓'
    printf "%$((width - filled))s" | tr ' ' '░'
    printf "] %3d%%" "$percentage"
}

echo "🔄 RHDP Feedback Dashboard - Refresh"
echo ""

# Activate virtual environment
source venv/bin/activate

# Step 1: Query MCP database
show_progress 1 3 "Querying MCP database"
python3 analyze_mcp.py > /tmp/refresh_output.log 2>&1 &
PID=$!

# Show progress while running
while kill -0 $PID 2>/dev/null; do
    sleep 0.5
done
wait $PID

show_progress 2 3 "Generating analytics"
sleep 0.5

show_progress 3 3 "Complete"
echo ""
echo ""
echo "✅ Refresh complete!"
echo "🌐 Dashboard: http://localhost:3000/"
echo ""

# Show summary from output
if grep -q "Total ratings" /tmp/refresh_output.log; then
    echo "Summary:"
    grep -E "Total ratings|Average rating|Active incidents" /tmp/refresh_output.log | sed 's/^/  /'
fi
echo ""
