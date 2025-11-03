import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'

const defaultApiBase = 'http://localhost:4000'

export default function App() {
  const [apiBase, setApiBase] = useState(() => (
    import.meta.env.VITE_API_BASE || defaultApiBase
  ))
  const [nodes, setNodes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [registering, setRegistering] = useState(false)

  const client = useMemo(() => axios.create({ baseURL: apiBase }), [apiBase])

  async function loadNodes() {
    setLoading(true)
    setError('')
    try {
      const { data } = await client.get('/nodes')
      setNodes(data)
    } catch (e) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNodes()
  }, [apiBase])

  async function handleUpload(e) {
    e.preventDefault()
    if (!file) return
    setError('')
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      await client.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      await loadNodes()
      alert('Upload dispatched to connected nodes')
    } catch (e) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleQuickRegister(nodeId, port) {
    setError('')
    try {
      setRegistering(true)
      await client.post('/register', { nodeId, ip: '127.0.0.1', port })
      await loadNodes()
    } catch (e) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setRegistering(false)
    }
  }

  async function handleDisconnect(nodeId) {
    setError('')
    try {
      await client.post('/disconnect', { nodeId })
      await loadNodes()
    } catch (e) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif, system-ui', padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 8 }}>Node Management UI</h1>
      <p style={{ marginTop: 0, color: '#555' }}>API Base: {apiBase}</p>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <section style={{ flex: '1 1 320px', border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0 }}>Upload file to nodes</h2>
          <form onSubmit={handleUpload}>
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
            <button type="submit" style={{ marginLeft: 12 }} disabled={!file || uploading}>{uploading ? 'Uploading…' : 'Upload'}</button>
          </form>
          <p style={{ fontSize: 12, color: '#666' }}>This uses CMS endpoint POST /upload</p>
        </section>

        <section style={{ flex: '1 1 320px', border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0 }}>Register node</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button disabled={registering} onClick={() => handleQuickRegister('node-1', 5001)}>{registering ? '…' : 'Register node-1'}</button>
            <button disabled={registering} onClick={() => handleQuickRegister('node-2', 5002)}>{registering ? '…' : 'Register node-2'}</button>
            <button disabled={registering} onClick={() => handleQuickRegister('node-3', 5003)}>{registering ? '…' : 'Register node-3'}</button>
          </div>
          <p style={{ fontSize: 12, color: '#666' }}>Ensure corresponding node processes are running on ports 5001/5002/5003.</p>
          <p style={{ fontSize: 12, color: '#666' }}>Uses CMS endpoint POST /register</p>
        </section>
      </div>

      <section style={{ marginTop: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 style={{ margin: 0 }}>Nodes</h2>
          <button onClick={loadNodes} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        </div>
        {error && <p style={{ color: 'crimson' }}>{error}</p>}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Node ID</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>IP</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Port</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Connected</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Last Upload Status</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {nodes.map(n => (
              <tr key={n.node_id}>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{n.node_id}</td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{n.ip}</td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{n.port}</td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: n.connected ? '#e3f9e5' : '#fde8e8',
                    color: n.connected ? '#1f7a1f' : '#a61b1b',
                    fontSize: 12
                  }}>{n.connected ? 'Connected' : 'Disconnected'}</span>
                </td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: n.last_upload_status === 'SUCCESS' ? '#e3f9e5' : (n.last_upload_status === 'FAILED' ? '#fde8e8' : '#f1f5f9'),
                    color: n.last_upload_status === 'SUCCESS' ? '#1f7a1f' : (n.last_upload_status === 'FAILED' ? '#a61b1b' : '#334155'),
                    fontSize: 12
                  }}>{n.last_upload_status}</span>
                </td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                  <button onClick={() => handleDisconnect(n.node_id)} disabled={!n.connected}>Disconnect</button>
                </td>
              </tr>
            ))}
            {nodes.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: 12, color: '#666' }}>No nodes yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: 24 }}>
        <h3 style={{ marginTop: 0 }}>Settings</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input value={apiBase} onChange={e => setApiBase(e.target.value)} style={{ width: 360 }} />
          <button onClick={() => setApiBase(defaultApiBase)}>Reset</button>
        </div>
        <p style={{ fontSize: 12, color: '#666' }}>Change API base if CMS runs elsewhere</p>
      </section>
    </div>
  )
}


