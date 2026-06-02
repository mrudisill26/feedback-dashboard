# RHDP Feedback Analysis System

Comprehensive feedback analysis for Red Hat Demo Platform combining MCP database ratings, JIRA incidents, and AI-powered comment analysis.

## Overview

This system collects feedback from multiple sources and generates actionable insights:

1. **MCP Database**: Customer ratings and comments
2. **JIRA**: Incident tracking
3. **AI Analysis**: Local LLM for comment quality scoring
4. **Slack Integration**: (Coming soon) Bug and performance issue tracking from Slack channels

## Quick Start

### 1. Generate Static Report (Primary Deliverable)

```bash
# Run analysis and generate Markdown report
python3 analyze_mcp.py
python3 generate_report.py

# View the report
cat FEEDBACK_REPORT.md
```

This creates a comprehensive static Markdown report with:
- Executive summary with Platform Health Score
- Top priorities requiring immediate attention
- Platform-wide issues affecting multiple labs
- Lab-specific performance breakdown
- Trends over time
- Keyword analysis
- AI-powered insights
- Actionable recommendations

### 2. Interactive Dashboard (Optional)

For interactive exploration:

```bash
cd dashboard
npm install
npm run dev
```

Access at http://localhost:3000

Deployed at: https://feedback-dashboard-mu.vercel.app/

## Scripts

### Core Analysis

**`analyze_mcp.py`** - Main analytics engine
- Queries MCP database via JSON-RPC API
- Joins with JIRA incident data
- Calculates Platform Health Score
- Detects platform-wide issues
- Generates priorities
- Outputs to `dashboard/public/data/analysis.json`

**`generate_report.py`** - Static report generator
- Reads analysis.json and AI analysis data
- Generates comprehensive Markdown report
- Professional formatting
- Outputs to `FEEDBACK_REPORT.md`

### AI Analysis

**`ai_analyze_incremental.py`** - AI-powered comment analysis
- Uses local Ollama LLM (llama3.2:3b)
- Scores comment quality (0-100)
- Categorizes as high/medium/low value or noise
- Classifies lab-specific vs platform-wide issues
- Incremental processing (only new comments)
- Outputs to `ai_analysis_full.json`

### Slack Integration (Coming Soon)

**`analyze_slack.py`** - Slack channel analysis
- Fetches messages from specified channel
- AI categorization: bugs vs performance issues
- Severity scoring
- Keyword extraction
- Requires: `slack_config.json` (template provided)

## Configuration

### MCP Database Access

Credentials are embedded in `analyze_mcp.py`:
- URL: https://reporting-mcp.apps.ocpv-infra01.dal12.infra.demo.redhat.com/mcp/
- Bearer token already configured

### Slack (Optional)

Copy template and fill in credentials:
```bash
cp slack_config.template.json slack_config.json
```

Required:
- Bot token (starts with `xoxb-`)
- Channel ID
- Lookback days (default: 90)

## Data Flow

```
MCP Database → analyze_mcp.py → analysis.json
                                     ↓
                                generate_report.py → FEEDBACK_REPORT.md
                                     ↓
                                 Dashboard UI (optional)

MCP Comments → ai_analyze_incremental.py → ai_analysis_full.json
                                                ↓
                                           Dashboard AI Insights

Slack Channel → analyze_slack.py → slack_analysis.json
                                         ↓
                                    Dashboard Slack Insights
```

## Platform Health Score

Composite metric (0-100) calculated from:

- **Rating Component (40pts)**: Based on average customer rating
- **Incident Component (30pts)**: Active vs total incidents ratio
- **Trend Component (20pts)**: Week-over-week rating direction
- **Issue Rate Component (10pts)**: Percentage of negative (1-2 star) ratings

**Interpretation:**
- 80-100: Healthy
- 60-79: Moderate (needs attention)
- 0-59: Critical (immediate action required)

## Automation

**Manual Refresh:**
```bash
./refresh.sh
```

**Weekly Cron:**
```bash
./weekly_refresh.sh
```

Add to crontab:
```
0 9 * * 1 /path/to/weekly_refresh.sh
```

## Requirements

**Python Dependencies:**
```bash
pip3 install --break-system-packages requests pandas ollama
```

**Dashboard (Optional):**
```bash
cd dashboard
npm install
```

## Project Structure

```
feedback-dashboard/
├── analyze_mcp.py              # Main analytics engine
├── generate_report.py          # Report generator
├── ai_analyze_incremental.py   # AI comment analysis
├── analyze_slack.py            # Slack integration
├── refresh.sh                  # Manual refresh script
├── weekly_refresh.sh           # Weekly automation
├── FEEDBACK_REPORT.md          # Generated report (primary deliverable)
├── slack_config.template.json  # Slack config template
└── dashboard/                  # React dashboard (optional)
    ├── src/
    ├── public/data/
    │   ├── analysis.json
    │   ├── ai_analysis_full.json
    │   └── slack_analysis.json
    └── package.json
```
