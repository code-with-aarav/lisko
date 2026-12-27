import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { CardZoomLayer } from './components/CardZoomLayer';
import { preloadCardImages } from './components/CardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CrewProvider } from './crew/CrewContext';
import './index.css';

window.addEventListener('load', preloadCardImages, { once: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <CrewProvider>
        <App />
        <CardZoomLayer />
      </CrewProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
