import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import './Article.css';

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

function formatDate(dateStr) {
  const [year, month, day] = dateStr.split('-');
  const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  return `${day} ${months[parseInt(month, 10) - 1]} ${year}`;
}

export default function Article({ articleId }) {
  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/articles/${articleId}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setMarkdown(data.markdown))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [articleId]);

  return (
    <div className="article">
      <div className="article-header">
        <h1>{formatDate(articleId)}</h1>
      </div>

      <div className="article-body">
        {loading && <p>Loading…</p>}
        {error && <p className="error">Error: {error}</p>}
        {!loading && !error && (
          <div className="article-markdown">
            <ReactMarkdown
              remarkPlugins={[remarkBreaks]}
              components={{
                h2: ({ children }) => {
                  const text = Array.isArray(children) ? children.join('') : children;
                  return <h2 id={slugify(text)}>{children}</h2>;
                },
              }}
            >{markdown}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
