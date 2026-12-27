import {
  CloudIcon,
  CloudSunIcon,
  FogIcon,
  RainIcon,
  SnowIcon,
  StormIcon,
  SunIcon,
} from './Icons.jsx';

function WeatherIcon({ iconKey, className = 'w-5 h-5' }) {
  switch (iconKey) {
    case 'sun':
      return <SunIcon className={`${className} text-amber-500`} />;
    case 'cloud-sun':
      return <CloudSunIcon className={`${className} text-sky-600`} />;
    case 'rain':
      return <RainIcon className={`${className} text-sky-700`} />;
    case 'snow':
      return <SnowIcon className={`${className} text-cyan-600`} />;
    case 'storm':
      return <StormIcon className={`${className} text-indigo-600`} />;
    case 'fog':
      return <FogIcon className={`${className} text-slate-500`} />;
    case 'cloud':
    default:
      return <CloudIcon className={`${className} text-slate-500`} />;
  }
}

export default WeatherIcon;
