import React from 'react';
import { createRoot } from 'react-dom/client';
import { ImmersiveApp } from './ImmersiveApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><ImmersiveApp /></React.StrictMode>);
