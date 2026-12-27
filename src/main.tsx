import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/dialogs.css';
import App from './App';
import { pathFromLegacyHash } from './app/paths';

// Bản cũ để token trong localStorage; giờ phiên nằm ở cookie HttpOnly.
localStorage.removeItem('mugen_token');
const legacy = pathFromLegacyHash(window.location.hash);
if (legacy) window.history.replaceState(null, '', legacy);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
