import React, { useState, useEffect } from 'react';
import './Content.css';

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

export default function Content({ articleId }) {
  const [titles, setTitles] = useState([]);

  useEffect(() => {
    setTitles([]);
    if (!articleId) return;
    fetch(`/api/articles/${articleId}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        const lines = data.markdown.split('\n');
        const headings = lines
          .filter(line => line.startsWith('## '))
          .map(line => line.replace(/^## /, '').trim());
        setTitles(headings);
      })
      .catch(() => {});
  }, [articleId]);

  return (
    <div className="content">
      <div className="content-header">
        <h1>CONTENT</h1>
      </div>

      <div className="content-list">
        {titles.map(title => (
          <p
            key={title}
            className="content-item"
            onClick={() => {
              const el = document.getElementById(slugify(title));
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {title}
          </p>
        ))}
      </div>
    </div>
  );
}
