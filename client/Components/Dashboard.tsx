import React, { useState, useEffect } from 'react';

type ResultRow = Record<string, string | number>;

interface ParsedConverterResponse {
  databaseQuery: string;
  databaseQueryResult: ResultRow[];
}

interface LogEntry {
  id: number;
  input: string;
  output: string;
  prompt: string;
  db_result: string;
  created_at: string;
}

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState<'query' | 'logs'>('query');
  const [naturalLanguageQuery, setNaturalLanguageQuery] = useState('');
  const [databaseQuery, setDatabaseQuery] = useState('');
  const [databaseQueryResults, setDatabaseQueryResults] = useState<ResultRow[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [explanationLoading, setExplanationLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'logs') {
      fetchLogs();
    }
  }, [activeTab]);

  const fetchLogs = async () => {
    setLogsLoading(true);
    try {
      const response = await fetch('/api/logs');
      if (response.ok) {
        const data = await response.json();
        setLogs(data);
      }
    } catch (_err) {
      console.error('Error fetching logs');
    } finally {
      setLogsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setDatabaseQuery('');
    setDatabaseQueryResults([]);
    setExplanation('');

    try {
      const converterResponse = await fetch('/api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ naturalLanguageQuery })
      });

      if (converterResponse.status !== 200) {
        const parsedError: { err: string } = await converterResponse.json();
        setError(parsedError.err);
      } else {
        const parsedConverterResponse: ParsedConverterResponse =
          await converterResponse.json();
        setDatabaseQuery(parsedConverterResponse.databaseQuery);
        setDatabaseQueryResults(parsedConverterResponse.databaseQueryResult);
      }
    } catch (_err) {
      setError('Error processing your request.');
    } finally {
      setLoading(false);
    }
  };

  const handleExplainQuery = async () => {
    setExplanationLoading(true);
    setExplanation('');
    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sqlQuery: databaseQuery })
      });

      if (response.ok) {
        const data = await response.json();
        setExplanation(data.explanation);
      } else {
        setExplanation('Failed to generate explanation.');
      }
    } catch (_err) {
      setExplanation('Error generating explanation.');
    } finally {
      setExplanationLoading(false);
    }
  };

  const renderTable = () => {
    if (databaseQueryResults.length === 0) return null;

    const columns = Object.keys(databaseQueryResults[0]);

    return (
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {databaseQueryResults.map((row, index) => (
            <tr key={index}>
              {columns.map((col) => (
                <td key={col}>{row[col]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const renderLogsTable = () => {
    if (logs.length === 0) {
      return <p>No logs available.</p>;
    }

    return (
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Input</th>
            <th>Output</th>
            <th>Prompt</th>
            <th>DB Result</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>{log.id}</td>
              <td>{log.input}</td>
              <td>{log.output}</td>
              <td style={{ maxWidth: '300px', overflow: 'auto', fontSize: '0.85em' }}>
                {log.prompt.substring(0, 100)}...
              </td>
              <td style={{ maxWidth: '300px', overflow: 'auto', fontSize: '0.85em' }}>
                {typeof log.db_result === 'string' 
                  ? log.db_result.substring(0, 100) 
                  : JSON.stringify(log.db_result).substring(0, 100)}...
              </td>
              <td>{new Date(log.created_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="container">
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'query' ? 'active' : ''}`}
          onClick={() => setActiveTab('query')}
        >
          Query
        </button>
        <button 
          className={`tab ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          Logs
        </button>
      </div>

      {activeTab === 'query' && (
        <>
          <form onSubmit={handleSubmit}>
            <textarea
              value={naturalLanguageQuery}
              onChange={(e) => setNaturalLanguageQuery(e.target.value)}
              placeholder="Enter your natural language query here..."
              required
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Converting...' : 'Convert and Execute'}
            </button>
          </form>
          {error && <p className="error">{error}</p>}
          {databaseQuery && (
            <div className="result">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Generated SQL Query:</h2>
                <button onClick={handleExplainQuery} disabled={explanationLoading}>
                  {explanationLoading ? 'Explaining...' : 'Explain SQL Query'}
                </button>
              </div>
              <pre>{databaseQuery}</pre>
              {explanation && (
                <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#0d141d', borderRadius: '5px', borderLeft: '3px solid #63a4ff' }}>
                  <h3 style={{ color: '#63a4ff', marginBottom: '10px', fontSize: '1rem' }}>Explanation:</h3>
                  <p style={{ color: '#c7d4ed', lineHeight: '1.6' }}>{explanation}</p>
                </div>
              )}
            </div>
          )}
          {databaseQueryResults.length > 0 && (
            <div className="result">
              <h2>Query Results:</h2>
              {renderTable()}
            </div>
          )}
        </>
      )}

      {activeTab === 'logs' && (
        <div className="logs-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>Query Logs</h2>
            <button onClick={fetchLogs} disabled={logsLoading}>
              {logsLoading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
          {renderLogsTable()}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
