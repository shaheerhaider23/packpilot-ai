import { Link } from 'react-router-dom';
import { LogoIcon } from './Icons.jsx';

function Footer() {
  return (
    <footer className="bg-white border-t border-stone-200 mt-auto">
      <div className="max-w-6xl mx-auto px-6 sm:px-8 lg:px-10 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-600 text-white">
              <LogoIcon className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-stone-900">PackPilot AI</p>
              <p className="text-xs text-stone-500">
                Your Intelligent Travel Packing Planner
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-stone-600">
            <Link to="/" className="hover:text-brand-700 transition-colors">
              Home
            </Link>
            <Link to="/dashboard" className="hover:text-brand-700 transition-colors">
              Dashboard
            </Link>
            <Link to="/create" className="hover:text-brand-700 transition-colors">
              Create Trip
            </Link>
            <Link to="/trips" className="hover:text-brand-700 transition-colors">
              My Trips
            </Link>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-stone-500">
          <p>Final-Year University AI Project &middot; PackPilot AI</p>
          <p>Open-Meteo Weather &middot; Gemini AI &middot; Saved locally in your browser</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
