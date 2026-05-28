import { useState } from 'react'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { format, parseISO } from 'date-fns'
import './Dashboard.css'

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

// Professional color palette
const COLORS = {
  primary: '#1976d2',
  success: '#2e7d32',
  warning: '#ed6c02',
  error: '#d32f2f',
  grey: {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#eeeeee',
    300: '#e0e0e0',
    400: '#bdbdbd',
    500: '#9e9e9e',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121'
  }
}

const Dashboard = ({ analysis }) => {
  const [timeRange, setTimeRange] = useState('all')
  const [view, setView] = useState('overview')
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 })

  if (!analysis) return null

  // Get pre-computed metrics for selected time range
  const metrics = analysis.metrics[timeRange]

  // Tooltip helper component
  const Tooltip = ({ term, definition }) => {
    const handleMouseEnter = (e) => {
      const rect = e.target.getBoundingClientRect()
      const tooltipWidth = 300 // max-width from CSS
      const tooltipHeight = 80 // estimated height

      let x = rect.left + rect.width / 2
      let y = rect.top - 10
      let position = 'top'

      // Check if tooltip goes off right edge
      if (x + tooltipWidth / 2 > window.innerWidth) {
        x = window.innerWidth - tooltipWidth / 2 - 10
      }

      // Check if tooltip goes off left edge
      if (x - tooltipWidth / 2 < 0) {
        x = tooltipWidth / 2 + 10
      }

      // Check if tooltip goes off top edge
      if (y - tooltipHeight < 0) {
        y = rect.bottom + 10
        position = 'bottom'
      }

      setTooltip({
        visible: true,
        text: definition,
        x,
        y,
        position
      })
    }

    const handleMouseLeave = () => {
      setTooltip({ visible: false, text: '', x: 0, y: 0, position: 'top' })
    }

    return (
      <span
        className="tooltip-term"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {term}
      </span>
    )
  }

  // Chart data with professional colors
  const ratingBarData = {
    labels: Object.keys(metrics.ratingDistribution),
    datasets: [{
      label: 'Ratings',
      data: Object.values(metrics.ratingDistribution),
      backgroundColor: [
        '#2e7d32',  // 5 stars - green
        '#66bb6a',  // 4 stars - light green
        '#9e9e9e',  // 3 stars - grey
        '#ef5350',  // 2 stars - light red
        '#c62828',  // 1 star - red
      ],
      borderRadius: 4
    }]
  }

  const topIssuesData = {
    labels: Object.keys(metrics.keywords),
    datasets: [{
      label: 'Mentions',
      data: Object.values(metrics.keywords),
      backgroundColor: COLORS.error,
      borderRadius: 4
    }]
  }

  const getTrendInfo = () => {
    if (!analysis.trends?.weekOverWeek) return null
    const trend = analysis.trends.weekOverWeek

    if (trend.direction === 'improving') {
      return { icon: '↗', color: COLORS.success, label: 'Improving' }
    } else if (trend.direction === 'declining') {
      return { icon: '↘', color: COLORS.error, label: 'Declining' }
    } else if (trend.direction === 'stable') {
      return { icon: '→', color: COLORS.grey[600], label: 'Stable' }
    }
    return { icon: '?', color: COLORS.grey[400], label: 'Insufficient Data' }
  }

  const trendInfo = getTrendInfo()

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 15,
          font: { size: 11, family: "'Inter', sans-serif" },
          color: COLORS.grey[700]
        }
      },
      tooltip: {
        backgroundColor: COLORS.grey[900],
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 4
      }
    }
  }

  const barOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: COLORS.grey[200],
          drawBorder: false
        },
        ticks: {
          color: COLORS.grey[600],
          font: { size: 11 }
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: COLORS.grey[600],
          font: { size: 11 }
        }
      }
    }
  }

  return (
    <div className="dashboard">
      {/* Custom Tooltip */}
      {tooltip.visible && (
        <div
          className={`custom-tooltip ${tooltip.position}`}
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`
          }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <h1>RHDP Feedback Dashboard</h1>
          <p className="subtitle">Customer satisfaction and operational metrics</p>
        </div>

        <div className="header-controls">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="time-range-select"
          >
            <option value="all">All Time</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="6m">Last 6 Months</option>
          </select>

          <select
            value={view}
            onChange={(e) => setView(e.target.value)}
            className="view-select"
          >
            <option value="overview">Overview</option>
            <option value="ratings">Ratings Analysis</option>
          </select>
        </div>
      </header>

      {/* Overview Dashboard */}
      {view === 'overview' && (
        <>
          {/* Key Metrics */}
          <div className="metrics-grid">
            <div className="metric-card health-card" style={{ borderLeftColor: trendInfo?.color || COLORS.grey[400] }}>
              <div className="metric-icon">
                <span className="status-indicator" style={{ background: trendInfo?.color || COLORS.grey[400] }}></span>
              </div>
              <div className="metric-content">
                <h3>
                  <Tooltip
                    term="Week Trend"
                    definition="Compares last 7 days average rating vs previous 7 days. Improving: getting better, Declining: getting worse, Stable: no significant change"
                  />
                </h3>
                <div className="metric-value" style={{ color: trendInfo?.color || COLORS.grey[400] }}>
                  {trendInfo?.icon} {trendInfo?.label || 'No Data'}
                </div>
                <div className="metric-detail">
                  {analysis.trends?.weekOverWeek ? (
                    `${analysis.trends.weekOverWeek.previousWeekAvg.toFixed(1)} → ${analysis.trends.weekOverWeek.currentWeekAvg.toFixed(1)} (${analysis.trends.weekOverWeek.change >= 0 ? '+' : ''}${analysis.trends.weekOverWeek.change.toFixed(1)}%)`
                  ) : 'Insufficient data'}
                </div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">★</div>
              <div className="metric-content">
                <h3>
                  <Tooltip
                    term="Avg Rating"
                    definition="Average (mean) rating across all customer feedback. Formula: sum of all ratings ÷ number of ratings. Scale: 1-5 stars."
                  />
                </h3>
                <div className="metric-value">{metrics.avgRating.toFixed(1)}/5</div>
                <div className="metric-detail">{metrics.totalRatings} total ratings</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">!</div>
              <div className="metric-content">
                <h3>
                  <Tooltip
                    term="Active Incidents"
                    definition="Number of ongoing infrastructure incidents that are not yet resolved. These are incidents where the 'resolved_at' field is empty."
                  />
                </h3>
                <div className="metric-value">{metrics.activeIncidents}</div>
                <div className="metric-detail">{metrics.totalIncidents} total incidents</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">□</div>
              <div className="metric-content">
                <h3>
                  <Tooltip
                    term="Open Requests"
                    definition="Number of new feature requests from Jira that have status 'New' (not yet started). These are requests waiting to be triaged or prioritized."
                  />
                </h3>
                <div className="metric-value">{metrics.requestsByStatus['New'] || 0}</div>
                <div className="metric-detail">{metrics.totalRequests} total requests</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">👍</div>
              <div className="metric-content">
                <h3>
                  <Tooltip
                    term="Positive Ratings"
                    definition="Percentage of customers who gave 4 or 5 stars, indicating satisfaction. Formula: (4-star + 5-star ratings) ÷ total ratings × 100"
                  />
                </h3>
                <div className="metric-value">{metrics.positivePercentage.toFixed(1)}%</div>
                <div className="metric-detail">4-5 star ratings</div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="charts-grid">
            <div className="chart-card">
              <h3>
                <Tooltip
                  term="Rating Distribution"
                  definition="Breakdown showing how many customers gave each star rating (1-5). Helps identify patterns like bimodal distributions where ratings cluster at extremes."
                />
              </h3>
              <div className="chart-container">
                <Bar data={ratingBarData} options={barOptions} />
              </div>
            </div>

            <div className="chart-card">
              <h3>
                <Tooltip
                  term="Top Issues (Keyword Analysis)"
                  definition="Frequency of key problem keywords found in customer comments. Uses regex to count mentions of: provisioning, failures, errors, version issues, outdated software."
                />
              </h3>
              <div className="chart-container">
                <Bar
                  data={topIssuesData}
                  options={{
                    ...barOptions,
                    indexAxis: 'y'
                  }}
                />
              </div>
            </div>
          </div>

          {/* Key Insight Box */}
          <div className="section-card" style={{ background: '#f8f9fa', borderLeft: '3px solid #1976d2' }}>
            <h3 style={{ color: '#1976d2' }}>
              📊 Key Insight: <Tooltip
                term="Bimodal Distribution"
                definition="A distribution with two peaks instead of one. In this case: many 5-star ratings (love it) and many 1-star ratings (hate it), but few ratings in the middle. Indicates reliability issues rather than product quality issues."
              />
            </h3>
            <div style={{ color: '#555', lineHeight: '1.7' }}>
              <p style={{ marginBottom: '0.75rem' }}>
                <strong>The paradox:</strong> 34% gave 5 stars (most common rating), yet only 47% gave 4-5 stars overall.
              </p>
              <p style={{ marginBottom: '0.75rem' }}>
                <strong>Why:</strong> This is a bimodal distribution with two peaks:
              </p>
              <ul style={{ marginLeft: '1.5rem', marginBottom: '0.75rem' }}>
                <li>🟢 <strong>33.9% gave 5 stars</strong> — when it works, customers love it</li>
                <li>🔴 <strong>28.1% gave 1 star</strong> — when it breaks, customers are frustrated</li>
                <li>🟡 <strong>Only 13.5% gave 4 stars</strong> — very few "satisfied but not amazed"</li>
              </ul>
              <p style={{ margin: 0, paddingTop: '0.5rem', borderTop: '1px solid #e0e0e0' }}>
                <strong>Bottom line:</strong> This isn't a product problem, it's a <strong>reliability problem</strong>.
                Reducing 1-star ratings from 28% to 10% would boost positive ratings from 47% to 65%.
              </p>
            </div>
          </div>

          {/* Recent Low Ratings */}
          {metrics.recentLowRatings.length > 0 && (
            <div className="section-card">
              <h3>
                <span className="status-indicator" style={{ background: COLORS.error }}></span>
                Recent Low Ratings — Action Required
              </h3>
              <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '-0.5rem', marginBottom: '1rem' }}>
                Showing 1-2 star ratings from the last 30 days
              </p>
              <div className="table-container">
                <table className="feedback-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Rating</th>
                      <th>Comment</th>
                      <th>
                        <span
                          className="tooltip-term"
                          title="Unique identifier for the lab provisioning request. First 8 characters shown; hover over ID in table for full UUID. Use this to look up which specific lab was involved."
                        >
                          Request ID
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.recentLowRatings.map((rating, index) => (
                      <tr key={index} className="low-rating-row">
                        <td>{format(parseISO(rating.date), 'MMM d, yyyy')}</td>
                        <td>
                          <span className="rating-badge low">
                            {rating.rating}/5
                          </span>
                        </td>
                        <td className="comment-cell">{rating.comment}</td>
                        <td>
                          <code
                            style={{ fontSize: '0.85rem', color: '#666', cursor: 'pointer' }}
                            title={rating.requestId}
                          >
                            {rating.requestIdShort}
                          </code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Ratings Deep Dive */}
      {view === 'ratings' && (
        <div className="deep-dive">
          <h2>Ratings Analysis</h2>
          <div className="charts-grid">
            <div className="chart-card wide">
              <h3>Rating Distribution</h3>
              <div className="chart-container">
                <Bar data={ratingBarData} options={barOptions} />
              </div>
            </div>
            <div className="stats-card">
              <h3>Statistics</h3>
              <ul className="stats-list">
                <li>Total Ratings <strong>{metrics.totalRatings}</strong></li>
                <li>
                  <Tooltip
                    term="Average"
                    definition="Mean rating: sum of all ratings ÷ number of ratings"
                  /> <strong>{metrics.avgRating.toFixed(1)}/5</strong>
                </li>
                <li>
                  <Tooltip
                    term="Positive"
                    definition="Percentage who gave 4-5 stars"
                  /> <strong>{metrics.positivePercentage.toFixed(1)}%</strong>
                </li>
                <li>
                  <Tooltip
                    term="Negative"
                    definition="Percentage who gave 1-2 stars"
                  /> <strong>{metrics.negativePercentage.toFixed(1)}%</strong>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Dashboard
