import { useState, useEffect } from 'react'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [data, setData] = useState({
    analysis: null,
    aiInsights: null,
    loading: true,
    error: null
  })
  const [refreshing, setRefreshing] = useState(false)

  const loadData = async () => {
      try {
        const [analysisResponse, aiResponse] = await Promise.all([
          fetch('/data/analysis.json'),
          fetch('/data/ai_analysis_full.json').catch(() => null)
        ])

        const analysis = await analysisResponse.json()
        const aiInsights = aiResponse ? await aiResponse.json() : null

        setData({
          analysis,
          aiInsights,
          loading: false,
          error: null
        })
      } catch (error) {
        console.error('Error loading data:', error)
        setData(prev => ({
          ...prev,
          loading: false,
          error: error.message
        }))
      }
    }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  if (data.loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading feedback data...</p>
      </div>
    )
  }

  if (data.error) {
    return (
      <div className="error-container">
        <h2>Error Loading Data</h2>
        <p>{data.error}</p>
      </div>
    )
  }

  return (
    <div className="app">
      <Dashboard
        analysis={data.analysis}
        aiInsights={data.aiInsights}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />
    </div>
  )
}

export default App
