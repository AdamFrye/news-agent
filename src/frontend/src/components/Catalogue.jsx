import React from 'react';
import StatusJog from './StatusJog';
import settingsIcon from '../assets/settings.svg';
import './Catalogue.css';

export default function Catalogue({ articles, onSelect }) {
  return (
    <div className="catalogue">
      <div className="catalogue-header">
        <h1>NEWS CATALOGUE</h1>
      </div>

      <div className="catalogue-list">
        {articles.length === 0 && (
          <p className="catalogue-empty">No Articles yet Summarized</p>
        )}
        {articles.length > 0 && articles.map(name => (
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
