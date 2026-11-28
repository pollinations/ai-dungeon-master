import { PolliProvider } from "@pollinations/sdk/react";
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// A browser can inherit a legacy OAuth fragment when following a redirect.
const fragment = new URLSearchParams(window.location.hash.slice(1));
if (fragment.has("api_key")) {
    window.history.replaceState({}, "", window.location.pathname + window.location.search);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PolliProvider appKey={import.meta.env.VITE_POLLINATIONS_APP_KEY} storage="sessionStorage" permissions={["profile", "usage"]}>
        <App />
    </PolliProvider>
  </StrictMode>,
)
