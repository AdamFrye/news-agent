import React, { useState, useEffect } from 'react';

function Catalogue() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/articles')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setArticles(data.articles))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{
      width: '20%',
      borderRight: '1px solid #000000',
      padding: '12px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column', // stack header / list / widget; lets the list grow & shrink
    }}>
      {/* NEWS CATALOGUE HEADER */}
      <div style={{
        borderBottom: '1px solid #000000',
        margin: '0 -12px 12px -12px', // bleed into the parent's 12px padding so the line spans edge-to-edge
        padding: '0 12px',           // keep the heading text off the edge
      }}>
        <h2>NEWS CATALOGUE</h2>
      </div>

      {/* SCROLLABLE NEWS CATALOGUE */}
      <div style={{
        flex: 1,        // take up all remaining vertical space
        minHeight: 0,   // allow a flex child to shrink below its content height (enables scrolling)
        overflowY: 'auto', // scroll when content overflows
      }}>
        {loading && <p>Loading…</p>}
        {error && <p style={{ color: 'red' }}>Error: {error}</p>}
        {!loading && !error && articles.map(name => (
          <p key={name} style={{ margin: '4px 0', cursor: 'pointer' }}>{name}</p>
        ))}
      </div>

      {/* BOTTOM WIDGET (MUST OF SIMILAR LENGTH AS ARTICLE ENTRIES) */}
      <div>

      </div>
    </div>
  );
}

const article = (
  <div style={{
    width: '70%',
    borderRight: '2px solid #000000',
    padding: '16px',
    boxSizing: 'border-box',
  }}>
    <h2>Main</h2>
    <p>This is the rest of the page.</p>
  </div>
)

const content = (
  <div style={{
    flex: 1,
    padding: '16px',
  }}>
    <h2>Content</h2>
    <p>Article 1</p>
  </div >
)

function App() {
  return (
    <div style={{
      display: 'flex',
      height: '100svh', // 100vh means 100% of the vertical viewports height. svh means it accounts for mobile browser ui
    }}>
      <Catalogue />
      {article}
      {content}
    </div>
  );
}

export default App;
