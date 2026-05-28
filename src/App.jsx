import { useState, useEffect } from 'react'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [data, setData] = useState({
    analysis: null,
    loading: true,
    error: null
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await fetch('/data/analysis.json')
        const analysis = await response.json()

        setData({
          analysis,
          loading: false,
          error: null
        })
      } catch (error) {
        setData(prev => ({
          ...prev,
          loading: false,
          error: error.message
        }))
      }
    }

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
      <Dashboard analysis={data.analysis} />
    </div>
  )
}

export default App
