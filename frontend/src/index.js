// frontend/src/index.js
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css'; // optional - only if installed
import './index.css';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const container = document.getElementById('root');

if (!container) {
  // Very defensive: display a clear message if the root element is missing
  console.error('React mount failed: #root element not found. Please add <div id="root"></div> to public/index.html');
  const body = document.getElementsByTagName('body')[0];
  const errBox = document.createElement('div');
  errBox.style =
    'padding:20px;background:#2b0f0f;color:#ffecec;font-family:Arial,Helvetica,sans-serif;position:fixed;left:20px;right:20px;top:20px;border-radius:8px;z-index:99999;';
  errBox.innerHTML =
    '<h2 style="margin:0 0 8px 0">Mount error</h2><div>Root element not found. Check <code>public/index.html</code> for <code>&lt;div id="root"&gt;&lt;/div&gt;</code>.</div>';
  body.insertBefore(errBox, body.firstChild);
} else {
  const root = ReactDOM.createRoot(container);
  root.render(<App />);
}
