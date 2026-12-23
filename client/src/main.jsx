import { createRoot } from 'react-dom/client';
import 'rsuite/dist/rsuite-no-reset.min.css';
import './styles/main.scss';
import App from './App.jsx';
createRoot(document.getElementById('root')).render(<App />);
