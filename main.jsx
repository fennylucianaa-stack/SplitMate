import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return React.createElement('div', { style: { padding: 24 } },
      React.createElement('b', null, 'Something went wrong.'),
      React.createElement('p', { style: { color: '#D14343', wordBreak: 'break-word' } }, String(this.state.err.message || this.state.err)));
  }
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Boundary><App /></Boundary></React.StrictMode>);
