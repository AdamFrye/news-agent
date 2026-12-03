import { useState, useEffect } from 'react';
import Catalogue from './components/Catalogue';
import Article from './components/Article';
import Content from './components/Content';

function App() {
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    fetch('/api/articles')
      .then(res => res.json())
      .then(data => {
        setArticles(data.articles);
        if (data.articles.length > 0) {
          setSelectedArticle(data.articles[0]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="app">
      <Catalogue articles={articles} onSelect={setSelectedArticle} />
      <Article articleId={selectedArticle} />
      <Content articleId={selectedArticle} />
    </div>
  );
}

export default App;
