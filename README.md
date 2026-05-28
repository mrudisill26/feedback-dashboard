# RHDP Feedback Dashboard

Professional dashboard for visualizing RHDP feedback data with Python-powered analysis.

## Architecture

**Python Analysis → JSON → React Dashboard**

- Analysis computed in Python (fast, scalable)
- Results exported to JSON (pre-computed metrics)
- Dashboard displays data (no heavy computation in browser)

## Features

- 📊 **Pre-computed Metrics** - CSAT, average ratings, incident tracking
- 🎯 **Multiple Views** - Overview, Ratings Deep Dive, Incidents, Feature Requests
- ⏰ **Time Filtering** - View data by time range (30d, 90d, 6m, all time)
- 📈 **Interactive Charts** - Pie charts, bar graphs, trend analysis
- 🚨 **Alert System** - Highlights critical low ratings and active incidents
- 🔍 **Keyword Analysis** - Automatic extraction of common issues from comments

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` folder.

## Workflow

### 1. Run Python Analysis (when data updates)

```bash
cd "/Users/erxu/Documents/feedback dashboard"
python3 analyze.py
```

This analyzes CSV files in `../data/` and generates `public/data/analysis.json`

### 2. Start Dashboard

```bash
npm run dev
```

Opens at `http://localhost:3000`

## Data Structure

**Source Data** (in `../data/` folder):
1. `ALL_ratings_with_comments_2024-2026.csv` - 2,395 customer ratings
2. `ALL_catalog_incidents_2024-2026.csv` - 838 incidents
3. `rhdp_feedback_export.csv` - 100 Jira feature requests

**Dashboard Data** (auto-generated):
- `public/data/analysis.json` - Pre-computed metrics for all time ranges

## Dashboard Views

### Overview (Default)
- Health status indicator
- Key metrics: CSAT, avg rating, active incidents, open requests
- Rating distribution pie chart
- Incidents by status
- Feature requests by status
- Top issues (keyword analysis)
- Recent low ratings table (action required)

### Ratings Deep Dive
- Detailed rating distribution
- Comprehensive statistics
- CSAT calculation
- Negative rating analysis

### Incidents
- Incident status breakdown
- Active vs resolved metrics
- Historical incident data

### Feature Requests
- Request status distribution
- Priority analysis
- Request tracking

## Time Range Filtering

- **All Time** - Complete dataset (2024-2026)
- **Last 30 Days** - Recent feedback
- **Last 90 Days** - Quarterly view
- **Last 6 Months** - Half-year trends

## Technologies

- **React 18** - UI framework
- **Vite** - Build tool
- **Chart.js** - Data visualization
- **date-fns** - Date manipulation
- **CSS3** - Modern styling with gradients and animations

## Current Performance (All Time)

Based on 2,395 ratings analyzed:
- **CSAT:** 47.4% (4-5 star ratings)
- **Average Rating:** 3.15/5
- **5-Star Rate:** 33.9% (812 ratings)
- **Negative Ratings:** 38.3% (1-2 stars)
- **Active Incidents:** 75
- **Open Feature Requests:** 69

## Benefits of Python Analysis

✅ **Simple** - Dashboard is just UI, no complex calculation logic  
✅ **Fast** - Instant page load, no browser computation  
✅ **Scalable** - Python handles millions of records efficiently  
✅ **Maintainable** - Analysis code easier to debug and extend  
✅ **Flexible** - Add new metrics by editing `analyze.py`

## Future Enhancements

- [ ] Automated analysis (cron job to run analyze.py daily)
- [ ] AI-powered qualitative analysis of comments (on hold - budget review)
- [ ] Trend analysis (week-over-week, month-over-month)
- [ ] Email/Slack alerts for critical issues
- [ ] Export reports (PDF, Excel)
- [ ] Comparative analysis (team vs team, product vs product)

## License

Internal use only - Red Hat
