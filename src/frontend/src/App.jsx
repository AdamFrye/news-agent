import { useState } from 'react';
import Catalogue from './components/Catalogue';
import Article from './components/Article';
import Content from './components/Content';

function App() {
  const [selectedArticle, setSelectedArticle] = useState('2026-12-02');

  return (
    <div className="app">
      <Catalogue onSelect={setSelectedArticle} />
      <Article articleId={selectedArticle} />
      <Content articleId={selectedArticle} />
    </div>
  );
}

export default App;
