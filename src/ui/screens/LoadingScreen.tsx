import React from 'react';
import './LoadingScreen.css';

export const LoadingScreen: React.FC = () => (
  <div className="screen loading-screen">
    <div className="loading-crest">
      <div className="crest-half red" />
      <div className="crest-half blue" />
    </div>
    <h1 className="title-hero">Crimson Line</h1>
    <p className="subtitle">Preparing the battlefield…</p>
    <div className="loading-bar">
      <div className="loading-bar-fill" />
    </div>
  </div>
);
