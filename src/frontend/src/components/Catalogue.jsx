import React, { useState, useEffect } from 'react';
import StatusJog from './StatusJog';
import settingsIcon from '../assets/settings.svg';
import './Catalogue.css';

export default function Catalogue({ onSelect }) {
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
    <div className="catalogue">
      <div className="catalogue-header">
        <h1>NEWS CATALOGUE</h1>
      </div>

      <div className="catalogue-list">
        {loading && <p>Loading…</p>}
        {error && <p className="error">Error: {error}</p>}
        {!loading && !error && articles.length === 0 && (
          <p className="catalogue-empty">No Articles yet Summarized</p>
        )}
        {!loading && !error && articles.length > 0 && articles.map(name => (
          <p
            key={name}
            className="catalogue-item"
            onClick={() => onSelect(name)}
          >
            {name}
          </p>
        ))}
      </div>

      <div className="catalogue-bottom">
        <StatusJog />
        <div className="settings-gear" title="Settings">
          <img src={settingsIcon} alt="Settings" width="20" height="20" />
        </div>
      </div>
    </div>
  );
}
