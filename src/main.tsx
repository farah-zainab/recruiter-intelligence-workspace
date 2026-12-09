import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import '@fontsource-variable/geist';
import './style.css';
import { DesignSystem } from './board/design-system';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user">{/^\/design-system\/?$/.test(location.pathname) ? <DesignSystem /> : <App />}</MotionConfig></StrictMode>);
