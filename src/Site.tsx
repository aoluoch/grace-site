import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import Navbar from "./components/Navbar.tsx";
import SessionTimeout from "./components/SessionTimeout.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";

/** The full site, kept separate so maintenance mode never loads it. */
export default function Site() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SessionTimeout />
        <Navbar />
        <App />
      </AuthProvider>
    </BrowserRouter>
  );
}
