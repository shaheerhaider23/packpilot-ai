import { Link } from 'react-router-dom';
import HeroIllustration from '../components/HeroIllustration.jsx';
import {
  ArrowRightIcon,
  ChecklistIcon,
  CloudSunIcon,
  CompassIcon,
  SparklesIcon,
} from '../components/Icons.jsx';

const FEATURES = [
  {
    icon: SparklesIcon,
    title: 'Smart Packing Plans',
    description:
      'Generate structured packing lists tailored to your destination, trip length, traveller count, and travel style.',
  },
  {
    icon: CloudSunIcon,
    title: 'Weather-Ready Categories',
    description:
      'Organizes essentials into Clothing, Footwear, Toiletries, Electronics, Travel Essentials, and Activity-Specific gear.',
  },
  {
    icon: ChecklistIcon,
    title: 'Interactive Progress Tracking',
    description:
      'Check off items, add custom gear, spot important unpacked items, and watch your readiness update live.',
  },
  {
    icon: CompassIcon,
    title: 'Saved Trips in Your Browser',
    description:
      'Every trip and packing update persists in Local Storage so you can return anytime without losing progress.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Enter Trip Details',
    description:
      'Choose your destination, travel dates, number of travellers, style, and planned activities.',
  },
  {
    step: '02',
    title: 'Review Your Packing Plan',
    description:
      'See categorized item recommendations with suggested quantities and clear explanations.',
  },
  {
    step: '03',
    title: 'Pack with Confidence',
    description:
      'Track packed items, add personal extras, and reach 100% readiness before departure.',
  },
];

function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-100 px-3.5 py-1 text-xs font-semibold text-teal-700">
                <SparklesIcon className="w-3.5 h-3.5" />
                Intelligent Travel Packing Planner
              </span>

              <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Pack smarter for every journey with{' '}
                <span className="text-teal-600">PackPilot AI</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-600 max-w-xl">
                Stop second-guessing what belongs in your suitcase. PackPilot AI
                helps you build organized, personalized packing lists based on your
                destination, trip duration, weather conditions, and planned
                activities.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-700 transition-colors shadow-sm"
                >
                  Get Started
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>

                <Link
                  to="/create"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  Plan a Trip
                </Link>
              </div>

              <p className="mt-5 text-xs text-slate-500">
                Stage 2 frontend prototype &middot; Uses sample packing data with full Local Storage persistence.
              </p>
            </div>

            <div>
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
            Features
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Everything you need to pack without stress
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Designed like a modern travel planner so every trip stays organized from
            planning to zipping up your bag.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
                <Icon className="w-5 h-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Three simple steps to a complete checklist
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
              >
                <span className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white">
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-slate-900 text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-bold">Ready to plan your next trip?</h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Explore sample trips on your dashboard or create your own personalized list.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-400 transition-colors shrink-0"
            >
              Open Dashboard
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
