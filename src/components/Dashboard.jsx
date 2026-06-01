import { useState, useEffect, useMemo } from 'react'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip as ChartTooltip, Legend } from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import { format, parseISO } from 'date-fns'
import './Dashboard.css'

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, ChartTooltip, Legend)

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

const Dashboard = ({ analysis, aiInsights, onRefresh, refreshing }) => {
  const [timeRange, setTimeRange] = useState('all')
  const [view, setView] = useState('overview')
  const [trendPeriod, setTrendPeriod] = useState('week')
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 })
  const [theme, setTheme] = useState('dark')
  const [sortColumn, setSortColumn] = useState('score') // 'score' or 'rating'
  const [sortDirection, setSortDirection] = useState('desc') // 'asc' or 'desc'
  const [currentPage, setCurrentPage] = useState(1)
  const [labSearchFilter, setLabSearchFilter] = useState('')
  const [minRatings, setMinRatings] = useState('all') // 'all', '5', '10', '20'
  const [expandedIssue, setExpandedIssue] = useState(null) // Track which platform issue is expanded
  const itemsPerPage = 20

  // Reset to page 1 when time range or view changes
  useEffect(() => {
    setCurrentPage(1)
  }, [timeRange, view])

  // Reset to page 1 if current page exceeds total pages (for AI Insights pagination)
  useEffect(() => {
    if (view === 'ai-insights' && aiInsights) {
      const results = aiInsights.results || []
      const actionableCount = results.filter(r => r.quality_score > 50).length
      const totalPages = Math.ceil(actionableCount / itemsPerPage)
      if (currentPage > totalPages && totalPages > 0) {
        setCurrentPage(1)
      }
    }
  }, [aiInsights, currentPage, view, itemsPerPage])

  if (!analysis) return null

  // Get pre-computed metrics for selected time range
  const metrics = analysis.metrics[timeRange]

  if (!metrics) {
    return (
      <div className={`dashboard ${theme}-mode`}>
        <div style={{ padding: '2rem', textAlign: 'center', color: theme === 'light' ? '#666' : '#9ca3af' }}>
          No data available for the selected time range
        </div>
      </div>
    )
  }

  // Info tooltip helper component
  const InfoTooltip = ({ term, definition }) => {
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

  // Memoize chart data to prevent rebuilding on every render
  const ratingBarData = useMemo(() => ({
    labels: Object.keys(metrics.ratingDistribution).reverse(),
    datasets: [{
      label: 'Ratings',
      data: Object.values(metrics.ratingDistribution).reverse(),
      backgroundColor: theme === 'light' ? [
        '#c62828',  // 1 star - red
        '#ef5350',  // 2 stars - light red
        '#9e9e9e',  // 3 stars - grey
        '#66bb6a',  // 4 stars - light green
        '#2e7d32',  // 5 stars - green
      ] : [
        '#ef5350',  // 1 star - lighter red for dark mode
        '#ff8a80',  // 2 stars - lighter
        '#bdbdbd',  // 3 stars - lighter grey
        '#81c784',  // 4 stars - lighter green
        '#66bb6a',  // 5 stars - lighter green
      ],
      borderRadius: 4
    }]
  }), [metrics.ratingDistribution, theme])

  const topIssuesData = useMemo(() => ({
    labels: Object.keys(metrics.keywords),
    datasets: [{
      label: 'Mentions',
      data: Object.values(metrics.keywords),
      backgroundColor: COLORS.primary,
      borderRadius: 4
    }]
  }), [metrics.keywords])

  const getTrendInfo = () => {
    if (!analysis.trends?.week) return null
    const trend = analysis.trends.week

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

  // Trend line chart data
  const getTrendChartData = () => {
    if (!analysis.trends || !analysis.trends[trendPeriod]) return null

    const trendData = analysis.trends[trendPeriod]
    const labels = ['1', '2', '3', '4', '5']

    const periodLabels = {
      week: { current: 'Last 7 Days', previous: 'Previous 7 Days' },
      month: { current: 'Last 30 Days', previous: 'Previous 30 Days' },
      year: { current: 'Last 6 Months', previous: 'Previous 6 Months' }
    }

    // Get average ratings for current and previous periods
    const currentAvg = trendData.currentAvg || 0
    const previousAvg = trendData.previousAvg || 0

    // Calculate max percentage for y-positioning of markers
    const allPercentages = labels.flatMap(star => [
      trendData.previous[star],
      trendData.current[star]
    ])
    const maxPct = Math.max(...allPercentages)
    const markerY = maxPct * 0.9 // Same height for both markers

    return {
      labels: [1, 2, 3, 4, 5],
      datasets: [
        {
          label: periodLabels[trendPeriod].previous,
          data: labels.map((star, idx) => ({ x: idx + 1, y: trendData.previous[star] })),
          borderColor: COLORS.grey[400],
          backgroundColor: COLORS.grey[400],
          tension: 0.3,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: periodLabels[trendPeriod].current,
          data: labels.map((star, idx) => ({ x: idx + 1, y: trendData.current[star] })),
          borderColor: COLORS.primary,
          backgroundColor: COLORS.primary,
          tension: 0.3,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'Previous Avg',
          data: [{ x: previousAvg, y: markerY }],
          type: 'scatter',
          borderColor: COLORS.grey[600],
          backgroundColor: COLORS.grey[600],
          pointRadius: 6,
          pointStyle: 'triangle',
          showLine: false,
          pointBorderWidth: 1.5,
          avgValue: previousAvg
        },
        {
          label: 'Current Avg',
          data: [{ x: currentAvg, y: markerY }],
          type: 'scatter',
          borderColor: COLORS.success,
          backgroundColor: COLORS.success,
          pointRadius: 6,
          pointStyle: 'triangle',
          showLine: false,
          pointBorderWidth: 1.5,
          avgValue: currentAvg
        }
      ]
    }
  }

  // Memoize chart options to prevent rebuilding on every render
  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 15,
          font: { size: 11, family: "Open Sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
          color: theme === 'light' ? COLORS.grey[700] : '#c9d1d9'
        }
      },
      tooltip: {
        backgroundColor: theme === 'light' ? COLORS.grey[900] : '#1a2332',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 4,
        borderColor: theme === 'light' ? 'transparent' : '#3d4f66',
        borderWidth: theme === 'light' ? 0 : 1
      }
    }
  }), [theme])

  const barOptions = useMemo(() => ({
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: theme === 'light' ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)',
          drawBorder: false
        },
        ticks: {
          color: theme === 'light' ? COLORS.grey[600] : '#e8eef5',
          font: { size: 11, family: "'Open Sans', sans-serif" }
        },
        title: {
          display: true,
          text: 'Count',
          color: theme === 'light' ? COLORS.grey[700] : '#e8eef5',
          font: { size: 12, weight: '600', family: "'Open Sans', sans-serif" }
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: theme === 'light' ? COLORS.grey[600] : '#e8eef5',
          font: { size: 11, family: "'Open Sans', sans-serif" }
        }
      }
    }
  }), [chartOptions, theme])

  // AI Insights calculations (moved outside render function to avoid hook issues)
  const aiInsightsData = useMemo(() => {
    if (!aiInsights || view !== 'ai-insights') return null

    // Filter results by time range
    const now = new Date()
    let cutoffDate = null

    if (timeRange === '30d') {
      cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    } else if (timeRange === '90d') {
      cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    } else if (timeRange === '6m') {
      cutoffDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)
    }

    const allResults = aiInsights.results || []

    const results = cutoffDate
      ? allResults.filter(r => {
          if (!r.created_at) return true
          const commentDate = new Date(r.created_at)
          return commentDate >= cutoffDate
        })
      : allResults

    const total = results.length
    const status = aiInsights.status || 'unknown'

    const qualityBreakdown = {
      'Noise (0-25)': results.filter(r => r.quality_score <= 25).length,
      'Low Value (26-50)': results.filter(r => r.quality_score > 25 && r.quality_score <= 50).length,
      'Medium Value (51-75)': results.filter(r => r.quality_score > 50 && r.quality_score <= 75).length,
      'High Value (76-100)': results.filter(r => r.quality_score > 75).length,
    }

    const issueCategories = {}
    results.forEach(r => {
      if (r.insights && r.insights.category) {
        const cat = r.insights.category
        issueCategories[cat] = (issueCategories[cat] || 0) + 1
      }
    })

    let actionableComments = results.filter(r => r.quality_score > 50)
    actionableComments.sort((a, b) => {
      let compareValue = 0
      if (sortColumn === 'score') {
        compareValue = a.quality_score - b.quality_score
      } else if (sortColumn === 'rating') {
        compareValue = a.rating - b.rating
      }
      return sortDirection === 'asc' ? compareValue : -compareValue
    })

    return {
      results,
      total,
      status,
      allResults,
      qualityBreakdown,
      issueCategories,
      actionableComments
    }
  }, [aiInsights, view, timeRange, sortColumn, sortDirection])

  const renderAIInsights = () => {
    console.log('renderAIInsights called', { aiInsights: !!aiInsights, aiInsightsData: !!aiInsightsData, view })

    if (!aiInsights) {
      console.log('No aiInsights data')
      return (
        <div className="ai-insights">
          <h2>AI Insights</h2>
          <div className="section-card">
            <p style={{ color: theme === 'light' ? '#666' : '#9ca3af' }}>AI analysis data not available.</p>
            <p style={{ color: theme === 'light' ? '#666' : '#9ca3af', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Run the AI analysis script to generate insights.
            </p>
          </div>
        </div>
      )
    }

    if (!aiInsightsData) {
      console.log('No aiInsightsData computed')
      return (
        <div className="ai-insights">
          <h2>AI Insights</h2>
          <div className="section-card">
            <p style={{ color: theme === 'light' ? '#666' : '#9ca3af' }}>Processing AI insights data...</p>
          </div>
        </div>
      )
    }

    const { results, total, status, allResults, qualityBreakdown, issueCategories, actionableComments } = aiInsightsData

    // Check if we have AI data but it's filtered out
    if (total === 0 && allResults.length > 0) {
      return (
        <div className="ai-insights">
          <h2>AI Insights</h2>
          <div className="section-card">
            <p style={{ color: theme === 'light' ? '#666' : '#9ca3af', textAlign: 'center', padding: '2rem' }}>
              No comments in this time range. Try selecting "All Time" to see all analyzed comments.
            </p>
          </div>
        </div>
      )
    }

    const handleSort = (column) => {
      if (sortColumn === column) {
        // Toggle direction if clicking the same column
        setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
      } else {
        // New column, default to descending
        setSortColumn(column)
        setSortDirection('desc')
      }
      // Reset to first page when sort changes
      setCurrentPage(1)
    }

    const handleSortKeyPress = (e, column) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleSort(column)
      }
    }

    // Pagination calculations
    const totalPages = Math.ceil(actionableComments.length / itemsPerPage)
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const paginatedComments = actionableComments.slice(startIndex, endIndex)

    const handlePageChange = (page) => {
      setCurrentPage(page)
      // Scroll to top of table
      document.querySelector('.table-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    const handlePageKeyPress = (e, action) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (action === 'prev' && currentPage > 1) {
          handlePageChange(currentPage - 1)
        } else if (action === 'next' && currentPage < totalPages) {
          handlePageChange(currentPage + 1)
        } else if (typeof action === 'number') {
          handlePageChange(action)
        }
      }
    }

    return (
      <div className="ai-insights">
        <h2>AI Insights</h2>

        {/* Progress Banner */}
        {status === 'in_progress' && (
          <div className="alert-banner info">
            <span className="spinner">⏳</span>
            <div>
              <strong>⚡ Analysis in progress:</strong> {total} of 2,348 comments analyzed ({(total/2348*100).toFixed(1)}%)
              <br />
              <small>This page updates automatically every 30 seconds. Keep this tab open to monitor progress.</small>
            </div>
          </div>
        )}

        {/* Quality Breakdown */}
        <div className="section-card">
          <h3>Comment Quality Distribution</h3>
          <p className="section-text">
            AI-scored quality of {total} analyzed comments (0-100 scale)
          </p>
          <div className="quality-grid">
            {Object.entries(qualityBreakdown).map(([label, count]) => {
              const pct = total > 0 ? (count / total * 100).toFixed(1) : 0
              const colorMap = {
                'Noise (0-25)': '#9e9e9e',
                'Low Value (26-50)': '#ef5350',
                'Medium Value (51-75)': '#ffa726',
                'High Value (76-100)': '#66bb6a'
              }
              return (
                <div key={label} className="quality-item" style={{ borderLeftColor: colorMap[label] }}>
                  <div className="quality-label">{label}</div>
                  <div className="quality-value">{count}</div>
                  <div className="quality-pct">{pct}%</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Issue Categories */}
        {Object.keys(issueCategories).length > 0 && (
          <div className="section-card">
            <h3>Issue Categories</h3>
            <p className="section-text">
              Problems identified from {actionableComments.length} actionable comments
            </p>
            <div className="issue-categories">
              {Object.entries(issueCategories)
                .sort((a, b) => b[1] - a[1])
                .map(([category, count]) => {
                  const pct = actionableComments.length > 0 ? (count / actionableComments.length * 100).toFixed(1) : 0
                  return (
                    <div key={category} className="issue-category-item">
                      <div className="issue-category-label">
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </div>
                      <div className="issue-category-bar" style={{ width: `${pct}%` }}></div>
                      <div className="issue-category-count">{count} ({pct}%)</div>
                    </div>
                  )
                })}
            </div>
          </div>
        )}

        {/* Actionable Feedback */}
        <div className="section-card">
          <h3>Actionable Feedback (Quality Score {'>'} 50)</h3>
          <p className="section-text">
            {actionableComments.length} valuable comments — Page {currentPage} of {totalPages}
          </p>
          <div className="table-container">
            <table className="feedback-table">
              <thead>
                <tr>
                  <th
                    onClick={() => handleSort('score')}
                    onKeyPress={(e) => handleSortKeyPress(e, 'score')}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    title="Click to sort by score"
                    role="button"
                    tabIndex={0}
                    aria-label={`Sort by score ${sortColumn === 'score' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : ''}`}
                  >
                    Score {sortColumn === 'score' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    onClick={() => handleSort('rating')}
                    onKeyPress={(e) => handleSortKeyPress(e, 'rating')}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    title="Click to sort by rating"
                    role="button"
                    tabIndex={0}
                    aria-label={`Sort by rating ${sortColumn === 'rating' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : ''}`}
                  >
                    Rating {sortColumn === 'rating' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th>Category</th>
                  <th>Scope</th>
                  <th>Comment</th>
                  <th>Problem Identified</th>
                </tr>
              </thead>
              <tbody>
                {paginatedComments.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className={`quality-badge ${item.quality_score > 75 ? 'high' : 'medium'}`}>
                        {item.quality_score}
                      </span>
                    </td>
                    <td>
                      <span className={`rating-badge ${item.rating <= 2 ? 'low' : ''}`}>
                        {item.rating}/5
                      </span>
                    </td>
                    <td className="table-cell-secondary">
                      {item.insights?.category || '-'}
                    </td>
                    <td className="table-cell-secondary">
                      {item.insights?.issue_scope === 'platform_wide' ? (
                        <span style={{ color: COLORS.error, fontSize: '0.85rem' }} title="Infrastructure/platform issue affecting multiple labs">
                          🌐 Platform
                        </span>
                      ) : item.insights?.issue_scope === 'lab_specific' ? (
                        <span style={{ color: COLORS.primary, fontSize: '0.85rem' }} title="Issue specific to this lab's content">
                          📝 Lab
                        </span>
                      ) : (
                        <span style={{ opacity: 0.5, fontSize: '0.85rem' }}>-</span>
                      )}
                    </td>
                    <td className="comment-cell">{item.comment}</td>
                    <td className="table-cell-tertiary">
                      {item.insights?.specific_problem || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                onKeyPress={(e) => handlePageKeyPress(e, 'prev')}
                disabled={currentPage === 1}
                className="pagination-button"
                aria-label="Previous page"
              >
                Previous
              </button>

              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                  // Show first, last, current, and 2 pages around current
                  const showPage = page === 1 ||
                                   page === totalPages ||
                                   Math.abs(page - currentPage) <= 2

                  if (!showPage) {
                    // Show ellipsis
                    if (page === currentPage - 3 || page === currentPage + 3) {
                      return <span key={page} className="pagination-ellipsis">...</span>
                    }
                    return null
                  }

                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      onKeyPress={(e) => handlePageKeyPress(e, page)}
                      className={`pagination-page ${page === currentPage ? 'active' : ''}`}
                      aria-label={`Page ${page}`}
                      aria-current={page === currentPage ? 'page' : undefined}
                    >
                      {page}
                    </button>
                  )
                })}
              </div>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                onKeyPress={(e) => handlePageKeyPress(e, 'next')}
                disabled={currentPage === totalPages}
                className="pagination-button"
                aria-label="Next page"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Token Usage */}
        {aiInsights.token_usage && (
          <div className="section-card">
            <h3>Analysis Statistics</h3>
            <div className="stats-grid">
              <div>
                <div className="stat-item-label">Comments Analyzed</div>
                <div className="stat-item-value">{total}</div>
              </div>
              <div>
                <div className="stat-item-label">Total Tokens</div>
                <div className="stat-item-value">{aiInsights.token_usage.total_tokens.toLocaleString()}</div>
              </div>
              <div>
                <div className="stat-item-label">Avg Tokens/Comment</div>
                <div className="stat-item-value">{Math.round(aiInsights.token_usage.avg_tokens_per_comment)}</div>
              </div>
              <div>
                <div className="stat-item-label">Processing Time</div>
                <div className="stat-item-value">{(aiInsights.processing_time_minutes / 60).toFixed(1)}h</div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`dashboard ${theme}-mode`}>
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
            <option value="overview">Overview (Executive)</option>
            <option value="labs">Labs Performance</option>
            <option value="ratings">Ratings Analysis</option>
            <option value="ai-insights">AI Insights</option>
          </select>

          <button
            onClick={onRefresh}
            className="refresh-button"
            disabled={refreshing}
            title="Refresh data from database"
          >
            {refreshing ? '⟳ Refreshing...' : '⟳ Refresh'}
          </button>

          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="theme-toggle"
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      {/* Executive Overview */}
      {view === 'overview' && (
        <>
          {/* Executive Summary - Health Score + Top Priorities */}
          <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
            {/* Platform Health Score */}
            {analysis.healthScore && (
              <div
                className="section-card"
                style={{
                  background: analysis.healthScore.overall >= 80 ? 'linear-gradient(135deg, #2e7d32 0%, #388e3c 100%)' :
                              analysis.healthScore.overall >= 60 ? 'linear-gradient(135deg, #ed6c02 0%, #f57c00 100%)' :
                              'linear-gradient(135deg, #d32f2f 0%, #e53935 100%)',
                  color: 'white',
                  padding: '1.25rem',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center'
                }}
              >
                <h2 style={{ fontSize: '0.8rem', opacity: 0.9, marginBottom: '0.35rem', color: 'white' }}>PLATFORM HEALTH SCORE</h2>
                <div style={{ fontSize: '3rem', fontWeight: '700', lineHeight: '1', color: 'white', marginBottom: '0.35rem' }}>
                  {analysis.healthScore.overall}<span style={{ fontSize: '1.5rem', opacity: 0.8 }}>/100</span>
                </div>
                <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem', opacity: 0.9, color: 'white' }}>
                  {analysis.trends?.week && `${analysis.trends.week.change >= 0 ? '↑' : '↓'} ${Math.abs(analysis.trends.week.change).toFixed(1)}% from last week`}
                </div>
                <div style={{
                  fontSize: '0.85rem',
                  opacity: 0.85,
                  color: 'white',
                  borderTop: '1px solid rgba(255,255,255,0.3)',
                  paddingTop: '0.75rem',
                  textAlign: 'center'
                }}>
                  <div style={{ marginBottom: '0.35rem' }}><strong>Calculation:</strong></div>
                  <div>Rating: {analysis.healthScore.components.rating}/40</div>
                  <div>Incidents: {analysis.healthScore.components.incidents}/30</div>
                  <div>Trend: {analysis.healthScore.components.trend}/20</div>
                  <div>Issue Rate: {analysis.healthScore.components.issueRate}/10</div>
                </div>
              </div>
            )}

            {/* Top 3 Priorities */}
            {analysis.priorities && analysis.priorities.length > 0 && (
              <div className="section-card">
                <h3>
                  <span className="status-indicator" style={{ background: COLORS.error }}></span>
                  Top Priorities This Week
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
                  {analysis.priorities.map((priority, index) => (
                    <div
                      key={index}
                      style={{
                        padding: '0.65rem 0.75rem',
                        borderLeft: `4px solid ${
                          priority.severity === 'CRITICAL' ? COLORS.error :
                          priority.severity === 'HIGH' ? COLORS.warning :
                          COLORS.grey[500]
                        }`,
                        background: theme === 'light' ? '#fafafa' : '#1a2332',
                        borderRadius: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          padding: '0.2rem 0.4rem',
                          borderRadius: '3px',
                          background: priority.severity === 'CRITICAL' ? COLORS.error :
                                     priority.severity === 'HIGH' ? COLORS.warning :
                                     COLORS.grey[600],
                          color: 'white'
                        }}>
                          {index + 1}. {priority.severity}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: theme === 'light' ? '#666' : '#9ca3af' }}>
                          → {priority.owner}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.25rem', color: theme === 'light' ? '#1a1a1a' : '#e8eef5' }}>
                        {priority.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: theme === 'light' ? '#888' : '#9ca3af' }}>
                        {priority.type === 'platform' ? `Platform-wide (${priority.affectedCount} affected)` :
                         priority.type === 'lab' ? `Lab-specific (${priority.affectedCount} ratings)` :
                         `Trend analysis (${priority.affectedCount} ratings)`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Stats - Condensed */}
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">
                <span className="status-indicator" style={{ background: trendInfo?.color || COLORS.grey[400] }}></span>
              </div>
              <div className="metric-content">
                <h3>
                  <InfoTooltip
                    term="Week Trend"
                    definition="Compares last 7 days average rating vs previous 7 days. Improving: getting better, Declining: getting worse, Stable: no significant change"
                  />
                </h3>
                <div className="metric-value" style={{ color: trendInfo?.color || COLORS.grey[400] }}>
                  {trendInfo?.icon} {trendInfo?.label || 'No Data'}
                </div>
                <div className="metric-detail">
                  {analysis.trends?.week ? (
                    `${analysis.trends.week.previousAvg.toFixed(2)} → ${analysis.trends.week.currentAvg.toFixed(2)} (${analysis.trends.week.change >= 0 ? '+' : ''}${analysis.trends.week.change.toFixed(1)}%)`
                  ) : 'Insufficient data'}
                </div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">★</div>
              <div className="metric-content">
                <h3>
                  <InfoTooltip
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
                  <InfoTooltip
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
                  <InfoTooltip
                    term="Open Requests"
                    definition="Number of new feature requests from Jira that have status 'New' (not yet started). These are requests waiting to be triaged or prioritized."
                  />
                </h3>
                <div className="metric-value">{metrics.requestsByStatus['New'] || 0}</div>
                <div className="metric-detail">{metrics.totalRequests} total requests</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">✓</div>
              <div className="metric-content">
                <h3>
                  <InfoTooltip
                    term="Positive Ratings"
                    definition="Percentage of customers who gave 4 or 5 stars, indicating satisfaction. Formula: (4-star + 5-star ratings) ÷ total ratings × 100"
                  />
                </h3>
                <div className="metric-value">{metrics.positivePercentage.toFixed(1)}%</div>
                <div className="metric-detail">4-5 star ratings</div>
              </div>
            </div>
          </div>

          {/* Platform-Wide Issues - Moved up in Overview */}
          {analysis.platformIssues && analysis.platformIssues.length > 0 && (
            <div className="section-card">
              <h3>
                <span className="status-indicator" style={{ background: COLORS.error }}></span>
                Platform-Wide Issues
              </h3>
              <p className="section-subtitle">
                Issues affecting multiple labs (not lab-specific) - Click any row to see detailed feedback by lab
              </p>
              <div className="table-container" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                <table className="feedback-table">
                  <thead>
                    <tr>
                      <th style={{ width: '30px' }}></th>
                      <th>Issue Pattern</th>
                      <th>Total Mentions</th>
                      <th>Labs Affected</th>
                      <th>Avg Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.platformIssues.map((issue, index) => (
                      <>
                        <tr
                          key={index}
                          onClick={() => setExpandedIssue(expandedIssue === index ? null : index)}
                          style={{
                            cursor: 'pointer',
                            backgroundColor: expandedIssue === index
                              ? (theme === 'light' ? '#f5f5f5' : '#1e2936')
                              : 'transparent'
                          }}
                        >
                          <td style={{ textAlign: 'center', fontSize: '0.9rem' }}>
                            {expandedIssue === index ? '▼' : '▶'}
                          </td>
                          <td style={{ fontWeight: '600' }}>{issue.pattern}</td>
                          <td>{issue.totalMentions}</td>
                          <td>
                            <span style={{
                              color: issue.affectedLabCount > 10 ? COLORS.error :
                                     issue.affectedLabCount > 5 ? COLORS.warning :
                                     theme === 'light' ? COLORS.grey[700] : '#e8eef5',
                              fontWeight: issue.affectedLabCount > 10 ? '600' : '400'
                            }}>
                              {issue.affectedLabCount} labs
                            </span>
                          </td>
                          <td>
                            <span className="rating-badge low">
                              {issue.avgRating}/5
                            </span>
                          </td>
                        </tr>
                        {expandedIssue === index && issue.labFeedback && (
                          <tr key={`${index}-expanded`}>
                            <td colSpan={5} style={{
                              backgroundColor: theme === 'light' ? '#fafafa' : '#0d1117',
                              padding: '1rem'
                            }}>
                              <div style={{ marginBottom: '0.75rem', fontWeight: '600', fontSize: '1rem' }}>
                                Feedback by Lab ({issue.affectedLabCount} labs):
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '500px', overflowY: 'auto' }}>
                                {issue.labFeedback.map((labData, labIndex) => (
                                  <div key={labIndex} style={{
                                    padding: '0.75rem',
                                    background: theme === 'light' ? '#ffffff' : '#1a2332',
                                    borderRadius: '4px',
                                    border: `1px solid ${theme === 'light' ? '#e0e0e0' : '#2d3a4d'}`
                                  }}>
                                    <div style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      marginBottom: '0.5rem',
                                      paddingBottom: '0.5rem',
                                      borderBottom: `1px solid ${theme === 'light' ? '#e0e0e0' : '#2d3a4d'}`
                                    }}>
                                      <span style={{ fontWeight: '600', color: theme === 'light' ? '#1a1a1a' : '#e8eef5' }}>
                                        {labData.labName}
                                      </span>
                                      <span style={{ fontSize: '0.85rem', color: theme === 'light' ? '#666' : '#9ca3af' }}>
                                        {labData.count} mentions • Avg: {labData.avgRating}/5
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                      {labData.comments.map((comment, commentIndex) => (
                                        <div key={commentIndex} style={{
                                          fontSize: '0.9rem',
                                          padding: '0.5rem',
                                          background: theme === 'light' ? '#f5f5f5' : '#0d1117',
                                          borderRadius: '3px',
                                          borderLeft: `3px solid ${comment.rating <= 2 ? COLORS.error : COLORS.warning}`
                                        }}>
                                          <div style={{ marginBottom: '0.25rem' }}>
                                            <span className="rating-badge low" style={{ fontSize: '0.75rem', padding: '0.15rem 0.35rem' }}>
                                              {comment.rating}/5
                                            </span>
                                            <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: theme === 'light' ? '#888' : '#9ca3af' }}>
                                              {comment.date}
                                            </span>
                                          </div>
                                          <div style={{ color: theme === 'light' ? '#333' : '#c9d1d9' }}>
                                            {comment.comment}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="section-subtitle" style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                Showing top 5 - these require infrastructure/platform team attention
              </p>
            </div>
          )}
        </>
      )}

      {/* Labs Performance View */}
      {view === 'labs' && (
        <>
          {/* Key Metrics for Labs View */}
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">□</div>
              <div className="metric-content">
                <h3>Total Labs</h3>
                <div className="metric-value">{metrics.labStats?.length || 0}</div>
                <div className="metric-detail">With feedback data</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">!</div>
              <div className="metric-content">
                <h3>High Issue Rate</h3>
                <div className="metric-value">
                  {metrics.labStats?.filter(lab => lab.lowRatingPct > 50 && lab.totalRatings >= 10).length || 0}
                </div>
                <div className="metric-detail">{'>'}50% low ratings, ≥10 reviews</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">✓</div>
              <div className="metric-content">
                <h3>Healthy Labs</h3>
                <div className="metric-value">
                  {metrics.labStats?.filter(lab => lab.lowRatingPct < 20 && lab.totalRatings >= 10).length || 0}
                </div>
                <div className="metric-detail">{'<'}20% low ratings, ≥10 reviews</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">★</div>
              <div className="metric-content">
                <h3>Avg Lab Rating</h3>
                <div className="metric-value">{metrics.avgRating.toFixed(2)}/5</div>
                <div className="metric-detail">Across all labs</div>
              </div>
            </div>
          </div>

          {/* All Labs Table - Moved from Overview */}
          {metrics.labStats && metrics.labStats.length > 0 && (() => {
            // Apply filters
            let filteredLabs = metrics.labStats

            // Filter by minimum ratings
            if (minRatings !== 'all') {
              const threshold = parseInt(minRatings)
              filteredLabs = filteredLabs.filter(lab => lab.totalRatings >= threshold)
            }

            // Filter by search text
            filteredLabs = filteredLabs.filter(lab =>
              lab.labName.toLowerCase().includes(labSearchFilter.toLowerCase())
            )

            return (
              <div className="section-card">
                <h3>
                  All Labs Ranked by Issue Rate
                </h3>
                <p className="section-subtitle">
                  All labs sorted by percentage of low ratings (1-2 stars) - {filteredLabs.length} of {metrics.labStats.length} labs shown
                </p>
                <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <select
                    value={minRatings}
                    onChange={(e) => setMinRatings(e.target.value)}
                    className="time-range-select"
                    style={{ width: '200px' }}
                  >
                    <option value="all">All Labs</option>
                    <option value="5">≥5 ratings</option>
                    <option value="10">≥10 ratings</option>
                    <option value="20">≥20 ratings</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Search labs..."
                    value={labSearchFilter}
                    onChange={(e) => setLabSearchFilter(e.target.value)}
                    className="time-range-select"
                    style={{ width: '300px' }}
                  />
                </div>
                <div className="table-container" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                  <table className="feedback-table">
                    <thead>
                      <tr>
                        <th>Lab Name</th>
                        <th>Total Ratings</th>
                        <th>Avg Rating</th>
                        <th>Low Ratings</th>
                        <th>Issue Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLabs.map((lab, index) => (
                        <tr key={index}>
                          <td style={{ maxWidth: '400px' }}>{lab.labName}</td>
                          <td>{lab.totalRatings}</td>
                          <td>
                            <span className={`rating-badge ${lab.avgRating < 3 ? 'low' : ''}`}>
                              {lab.avgRating}/5
                            </span>
                          </td>
                          <td>{lab.lowRatingCount}</td>
                          <td>
                            <span style={{
                              color: lab.lowRatingPct > 20 ? COLORS.error :
                                     lab.lowRatingPct > 10 ? COLORS.warning :
                                     theme === 'light' ? COLORS.grey[700] : '#e8eef5',
                              fontWeight: lab.lowRatingPct > 20 ? '600' : '400'
                            }}>
                              {lab.lowRatingPct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}
        </>
      )}

      {/* Ratings Analysis View - Detailed charts moved here */}
      {view === 'ratings' && (() => {
        try {
          return (
            <>
              {/* Key Metrics for Ratings View */}
              <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">★</div>
              <div className="metric-content">
                <h3>Average Rating</h3>
                <div className="metric-value">{metrics.avgRating.toFixed(2)}/5</div>
                <div className="metric-detail">{metrics.totalRatings} total ratings</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">✓</div>
              <div className="metric-content">
                <h3>Positive Ratings</h3>
                <div className="metric-value">{metrics.positivePercentage.toFixed(1)}%</div>
                <div className="metric-detail">4-5 stars</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">✗</div>
              <div className="metric-content">
                <h3>Negative Ratings</h3>
                <div className="metric-value">{metrics.negativePercentage.toFixed(1)}%</div>
                <div className="metric-detail">1-2 stars</div>
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">
                <span className="status-indicator" style={{ background: trendInfo?.color || COLORS.grey[400] }}></span>
              </div>
              <div className="metric-content">
                <h3>Week Trend</h3>
                <div className="metric-value" style={{ color: trendInfo?.color || COLORS.grey[400] }}>
                  {trendInfo?.icon} {trendInfo?.label || 'No Data'}
                </div>
                <div className="metric-detail">
                  {analysis.trends?.week ? (
                    `${analysis.trends.week.previousAvg.toFixed(2)} → ${analysis.trends.week.currentAvg.toFixed(2)}`
                  ) : 'Insufficient data'}
                </div>
              </div>
            </div>
          </div>

          {/* Charts - Now in Ratings View */}
          <div className="charts-grid">
            <div className="chart-card">
              <h3>
                <InfoTooltip
                  term="Rating Distribution"
                  definition="Breakdown showing how many customers gave each star rating (1-5). Helps identify patterns like bimodal distributions where ratings cluster at extremes."
                />
              </h3>
              <div className="chart-container">
                {metrics.totalRatings === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: theme === 'light' ? '#666' : '#9ca3af' }}>
                    No data for this time period
                  </div>
                ) : (
                  <Bar data={ratingBarData} options={barOptions} />
                )}
              </div>
            </div>

            <div className="chart-card">
              <h3>
                <InfoTooltip
                  term="Top Issues (Keyword Analysis)"
                  definition="Frequency of key problem keywords found in customer comments. Uses regex to count mentions of: provisioning, failures, errors, version issues, outdated software."
                />
              </h3>
              <div className="chart-container">
                {Object.values(metrics.keywords).every(v => v === 0) ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: theme === 'light' ? '#666' : '#9ca3af' }}>
                    No keyword mentions found in this time period
                  </div>
                ) : (
                  <Bar
                    data={topIssuesData}
                    options={{
                      ...barOptions,
                      indexAxis: 'y'
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Rating Trend Comparison */}
          {getTrendChartData() && (
            <div className="chart-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3>
                  <InfoTooltip
                    term="Rating Distribution Trends"
                    definition="Compare how rating distribution (% of each star rating) has changed between time periods. Shows which star ratings are increasing or decreasing."
                  />
                </h3>
                <select
                  value={trendPeriod}
                  onChange={(e) => setTrendPeriod(e.target.value)}
                  className="trend-period-select"
                >
                  <option value="week">Week Comparison</option>
                  <option value="month">Month Comparison</option>
                  <option value="year">6-Month Comparison</option>
                </select>
              </div>
              <div className="chart-container">
                <Line
                  data={getTrendChartData()}
                  options={{
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: {
                          padding: 15,
                          font: { size: 11, family: "Open Sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
                          color: theme === 'light' ? COLORS.grey[700] : '#c9d1d9'
                        }
                      },
                      tooltip: {
                        backgroundColor: theme === 'light' ? COLORS.grey[900] : '#1a2332',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        padding: 12,
                        cornerRadius: 4,
                        borderColor: theme === 'light' ? 'transparent' : '#3d4f66',
                        borderWidth: theme === 'light' ? 0 : 1,
                        callbacks: {
                          label: function(context) {
                            // For average markers (triangles), just show the number
                            if (context.dataset.avgValue !== undefined) {
                              return context.dataset.avgValue.toFixed(1)
                            }
                            return `${context.dataset.label}: ${context.parsed.y}%`
                          }
                        }
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: {
                          color: theme === 'light' ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)',
                          drawBorder: false
                        },
                        ticks: {
                          color: theme === 'light' ? COLORS.grey[600] : '#e8eef5',
                          font: { size: 11, family: "'Open Sans', sans-serif" },
                          callback: function(value) {
                            return value + '%'
                          }
                        },
                        title: {
                          display: true,
                          text: '% of Ratings',
                          color: theme === 'light' ? COLORS.grey[700] : '#e8eef5',
                          font: { size: 12, weight: '600', family: "'Open Sans', sans-serif" }
                        }
                      },
                      x: {
                        type: 'linear',
                        min: 0.8,
                        max: 5.2,
                        grid: {
                          display: false
                        },
                        ticks: {
                          color: theme === 'light' ? COLORS.grey[600] : '#e8eef5',
                          font: { size: 11, family: "'Open Sans', sans-serif" },
                          stepSize: 1,
                          values: [1, 2, 3, 4, 5],
                          callback: function(value) {
                            if ([1, 2, 3, 4, 5].includes(value)) {
                              return value + ' Star' + (value === 1 ? '' : 's')
                            }
                            return null
                          }
                        },
                        afterBuildTicks: function(axis) {
                          axis.ticks = [1, 2, 3, 4, 5].map(v => ({ value: v }))
                        }
                      }
                    }
                  }}
                />
              </div>
              <div className="trend-legend">
                <span className="trend-count">
                  n<sub>curr</sub> = {analysis.trends[trendPeriod].currentCount}
                </span>
                {' '}
                <span className="trend-count">
                  n<sub>prev</sub> = {analysis.trends[trendPeriod].previousCount}
                </span>
                {analysis.trends[trendPeriod].change !== undefined && (
                  <>
                    {' • '}
                    <span className="trend-summary" style={{
                      color: analysis.trends[trendPeriod].direction === 'improving' ? COLORS.success :
                             analysis.trends[trendPeriod].direction === 'declining' ? COLORS.error :
                             theme === 'light' ? COLORS.grey[600] : '#9ca3af'
                    }}>
                      Average {analysis.trends[trendPeriod].direction === 'improving' ? 'improved' :
                               analysis.trends[trendPeriod].direction === 'declining' ? 'declined' :
                               'unchanged'} from {analysis.trends[trendPeriod].previousAvg.toFixed(1)} to {analysis.trends[trendPeriod].currentAvg.toFixed(1)} ({analysis.trends[trendPeriod].change >= 0 ? '+' : ''}{analysis.trends[trendPeriod].change.toFixed(1)}%)
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Platform-Wide Issues */}
          {analysis.platformIssues && analysis.platformIssues.length > 0 && (
            <div className="section-card">
              <h3>
                <span className="status-indicator" style={{ background: COLORS.error }}></span>
                Platform-Wide Issues
              </h3>
              <p className="section-subtitle">
                Issues affecting multiple labs (not lab-specific) - Click any row to see affected labs
              </p>
              <div className="table-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                <table className="feedback-table">
                  <thead>
                    <tr>
                      <th style={{ width: '30px' }}></th>
                      <th>Issue Pattern</th>
                      <th>Total Mentions</th>
                      <th>Labs Affected</th>
                      <th>Avg Rating</th>
                      <th>Sample Comment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.platformIssues.map((issue, index) => (
                      <>
                        <tr
                          key={index}
                          onClick={() => setExpandedIssue(expandedIssue === index ? null : index)}
                          style={{
                            cursor: 'pointer',
                            backgroundColor: expandedIssue === index
                              ? (theme === 'light' ? '#f5f5f5' : '#1e2936')
                              : 'transparent'
                          }}
                        >
                          <td style={{ textAlign: 'center', fontSize: '0.9rem' }}>
                            {expandedIssue === index ? '▼' : '▶'}
                          </td>
                          <td style={{ fontWeight: '600' }}>{issue.pattern}</td>
                          <td>{issue.totalMentions}</td>
                          <td>
                            <span style={{
                              color: issue.affectedLabCount > 10 ? COLORS.error :
                                     issue.affectedLabCount > 5 ? COLORS.warning :
                                     theme === 'light' ? COLORS.grey[700] : '#e8eef5',
                              fontWeight: issue.affectedLabCount > 10 ? '600' : '400'
                            }}>
                              {issue.affectedLabCount} labs
                            </span>
                          </td>
                          <td>
                            <span className="rating-badge low">
                              {issue.avgRating}/5
                            </span>
                          </td>
                          <td className="comment-cell" style={{ maxWidth: '400px' }}>
                            {issue.sampleComments && issue.sampleComments[0]
                              ? issue.sampleComments[0].substring(0, 100) + (issue.sampleComments[0].length > 100 ? '...' : '')
                              : '-'}
                          </td>
                        </tr>
                        {expandedIssue === index && (
                          <tr key={`${index}-expanded`}>
                            <td colSpan={6} style={{
                              backgroundColor: theme === 'light' ? '#fafafa' : '#0d1117',
                              padding: '1rem'
                            }}>
                              <div style={{ marginBottom: '0.5rem', fontWeight: '600' }}>
                                Affected Labs ({issue.affectedLabCount}):
                              </div>
                              <ul style={{
                                columnCount: issue.affectedLabCount > 10 ? 2 : 1,
                                margin: 0,
                                paddingLeft: '1.5rem',
                                fontSize: '0.9rem',
                                lineHeight: '1.6'
                              }}>
                                {issue.affectedLabs.map((lab, labIndex) => (
                                  <li key={labIndex}>{lab}</li>
                                ))}
                                {issue.affectedLabCount > issue.affectedLabs.length && (
                                  <li style={{ fontStyle: 'italic', color: theme === 'light' ? '#666' : '#9ca3af' }}>
                                    ... and {issue.affectedLabCount - issue.affectedLabs.length} more labs
                                  </li>
                                )}
                              </ul>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="section-subtitle" style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
                💡 These issues require infrastructure/platform team attention, not individual lab authors
              </p>
            </div>
          )}

          {/* All Labs by Issue Rate */}
          {metrics.labStats && metrics.labStats.length > 0 && (() => {
            // Apply filters
            let filteredLabs = metrics.labStats

            // Filter by minimum ratings
            if (minRatings !== 'all') {
              const threshold = parseInt(minRatings)
              filteredLabs = filteredLabs.filter(lab => lab.totalRatings >= threshold)
            }

            // Filter by search text
            filteredLabs = filteredLabs.filter(lab =>
              lab.labName.toLowerCase().includes(labSearchFilter.toLowerCase())
            )

            return (
              <div className="section-card">
                <h3>
                  All Labs Ranked by Issue Rate
                </h3>
                <p className="section-subtitle">
                  All labs sorted by percentage of low ratings (1-2 stars) - {filteredLabs.length} of {metrics.labStats.length} labs shown
                </p>
                <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <select
                    value={minRatings}
                    onChange={(e) => setMinRatings(e.target.value)}
                    className="time-range-select"
                    style={{ width: '200px' }}
                  >
                    <option value="all">All Labs</option>
                    <option value="5">≥5 ratings</option>
                    <option value="10">≥10 ratings</option>
                    <option value="20">≥20 ratings</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Search labs..."
                    value={labSearchFilter}
                    onChange={(e) => setLabSearchFilter(e.target.value)}
                    className="time-range-select"
                    style={{ width: '300px' }}
                  />
                </div>
                <div className="table-container" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                  <table className="feedback-table">
                    <thead>
                      <tr>
                        <th>Lab Name</th>
                        <th>Total Ratings</th>
                        <th>Avg Rating</th>
                        <th>Low Ratings</th>
                        <th>Issue Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLabs.map((lab, index) => (
                        <tr key={index}>
                          <td style={{ maxWidth: '400px' }}>{lab.labName}</td>
                          <td>{lab.totalRatings}</td>
                          <td>
                            <span className={`rating-badge ${lab.avgRating < 3 ? 'low' : ''}`}>
                              {lab.avgRating}/5
                            </span>
                          </td>
                          <td>{lab.lowRatingCount}</td>
                          <td>
                            <span style={{
                              color: lab.lowRatingPct > 20 ? COLORS.error :
                                     lab.lowRatingPct > 10 ? COLORS.warning :
                                     theme === 'light' ? COLORS.grey[700] : '#e8eef5',
                              fontWeight: lab.lowRatingPct > 20 ? '600' : '400'
                            }}>
                              {lab.lowRatingPct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}

          {/* Top Issues Summary (from AI Insights) */}
          {aiInsights && aiInsights.results && aiInsights.results.length > 0 && (() => {
            // Get actionable comments
            const actionableResults = aiInsights.results.filter(r => r.quality_score > 50 && r.insights)

            // Count issues by category and priority
            const issueCounts = {}
            actionableResults.forEach(r => {
              if (r.insights && r.insights.category) {
                const key = r.insights.category
                if (!issueCounts[key]) {
                  issueCounts[key] = {
                    category: key,
                    count: 0,
                    highPriority: 0,
                    avgRating: 0,
                    totalRating: 0,
                    examples: []
                  }
                }
                issueCounts[key].count++
                if (r.insights.priority === 'critical' || r.insights.priority === 'high') {
                  issueCounts[key].highPriority++
                }
                issueCounts[key].totalRating += r.rating
                if (issueCounts[key].examples.length < 3) {
                  issueCounts[key].examples.push({
                    comment: r.comment,
                    problem: r.insights.specific_problem,
                    rating: r.rating
                  })
                }
              }
            })

            // Calculate average ratings and sort
            Object.values(issueCounts).forEach(issue => {
              issue.avgRating = issue.totalRating / issue.count
            })

            // Sort by: high priority count desc, then total count desc, then avg rating asc
            const topIssues = Object.values(issueCounts)
              .sort((a, b) => {
                if (b.highPriority !== a.highPriority) return b.highPriority - a.highPriority
                if (b.count !== a.count) return b.count - a.count
                return a.avgRating - b.avgRating
              })
              .slice(0, 3)

            if (topIssues.length === 0) return null

            return (
              <div className="section-card top-issues-summary">
                <h3>
                  <span className="status-indicator" style={{ background: COLORS.warning }}></span>
                  Key Action Items
                </h3>
                <p className="section-subtitle">
                  Top {topIssues.length} issues from AI analysis of customer feedback
                </p>
                <div className="action-items">
                  {topIssues.map((issue, idx) => (
                    <div key={issue.category} className="action-item">
                      <div className="action-item-header">
                        <span className="action-item-number">{idx + 1}</span>
                        <h4>{issue.category.charAt(0).toUpperCase() + issue.category.slice(1).replace(/_/g, ' ')}</h4>
                        <span className="action-item-badge">
                          {issue.count} mention{issue.count !== 1 ? 's' : ''}
                          {issue.highPriority > 0 && ` • ${issue.highPriority} high priority`}
                        </span>
                      </div>
                      {issue.examples[0] && (
                        <p className="action-item-example">
                          "{issue.examples[0].problem || issue.examples[0].comment}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}

          {/* Recent Low Ratings */}
          {metrics.recentLowRatings.length > 0 && (
            <div className="section-card">
              <h3>
                <span className="status-indicator" style={{ background: COLORS.error }}></span>
                Recent Low Ratings — Action Required
              </h3>
              <p className="section-subtitle">
                Showing 1-2 star ratings from the last 30 days
              </p>
              <div className="table-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                <table className="feedback-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Rating</th>
                      <th>Lab</th>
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
                        <td className="table-cell-secondary" style={{ maxWidth: '250px' }}>
                          {rating.labName || 'Unknown Lab'}
                        </td>
                        <td className="comment-cell">{rating.comment}</td>
                        <td>
                          <code
                            className="request-id-code"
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
          )
        } catch (error) {
          console.error('Ratings view error:', error)
          return (
            <div className="section-card">
              <h2>Ratings Analysis</h2>
              <p style={{ color: 'red' }}>Error loading ratings view: {error.message}</p>
              <p style={{ color: theme === 'light' ? '#666' : '#9ca3af', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Check browser console for details.
              </p>
            </div>
          )
        }
      })()}

      {/* Ratings Deep Dive */}
      {view === 'ratings' && (() => {
        try {
          return (
        <div className="deep-dive">
          <h2>Ratings Analysis</h2>
          <div className="ratings-analysis-grid">
            <div className="chart-card">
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
                  <InfoTooltip
                    term="Average"
                    definition="Mean rating: sum of all ratings ÷ number of ratings"
                  /> <strong>{metrics.avgRating.toFixed(1)}/5</strong>
                </li>
                <li>
                  <InfoTooltip
                    term="Positive"
                    definition="Percentage who gave 4-5 stars"
                  /> <strong>{metrics.positivePercentage.toFixed(1)}%</strong>
                </li>
                <li>
                  <InfoTooltip
                    term="Negative"
                    definition="Percentage who gave 1-2 stars"
                  /> <strong>{metrics.negativePercentage.toFixed(1)}%</strong>
                </li>
              </ul>
            </div>
          </div>
            </div>
          )
        } catch (error) {
          console.error('Ratings deep dive error:', error)
          return (
            <div className="section-card">
              <h2>Ratings Deep Dive</h2>
              <p style={{ color: 'red' }}>Error loading ratings analysis: {error.message}</p>
            </div>
          )
        }
      })()}

      {/* AI Insights */}
      {view === 'ai-insights' && (() => {
        try {
          return renderAIInsights()
        } catch (error) {
          console.error('AI Insights render error:', error)
          return (
            <div className="ai-insights">
              <h2>AI Insights</h2>
              <div className="section-card">
                <p style={{color: 'red'}}>Error rendering AI Insights: {error.message}</p>
                <p>Check browser console for details.</p>
              </div>
            </div>
          )
        }
      })()}

    </div>
  )
}

export default Dashboard
