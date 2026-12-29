import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import type { WeatherInfo } from '../types/trip';

interface WeatherWidgetProps {
  placeLabel: string;
  weather: WeatherInfo | null;
  loading: boolean;
  error: string | null;
  onRefresh?: () => void;
  compact?: boolean;
  tripStartIso?: string;
  tripDays?: number;
}

function getWeatherIcon(code?: number) {
  if (code === undefined) return CloudSun;
  if (code === 0 || code === 1) return Sun;
  if (code === 2) return CloudSun;
  if (code === 3) return Cloud;
  if (code === 45 || code === 48) return CloudFog;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return CloudSnow;
  if (code >= 95) return CloudLightning;
  if (code >= 51 && code <= 82) return CloudRain;
  return Cloud;
}

function formatDayShort(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function isWithinTrip(
  dateIso: string,
  tripStartIso?: string,
  tripDays?: number
): boolean {
  if (!tripStartIso || !tripDays) return false;
  const start = new Date(`${tripStartIso}T00:00:00Z`).getTime();
  const target = new Date(`${dateIso}T00:00:00Z`).getTime();
  const end = start + Math.max(0, tripDays - 1) * 86400000;
  return target >= start && target <= end;
}

export function WeatherWidget({
  placeLabel,
  weather,
  loading,
  error,
  onRefresh,
  compact = false,
  tripStartIso,
  tripDays,
}: WeatherWidgetProps) {
  const CurrentIcon = getWeatherIcon(weather?.weatherCode);

  if (loading && !weather) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 flex items-center gap-2">
        <RefreshCw className="h-4 w-4 animate-spin text-blue-700 shrink-0" />
        <span>Loading real-time weather for {placeLabel}...</span>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div
        role="status"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800 flex items-center justify-between gap-3"
      >
        <span>{error}</span>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="text-xs font-semibold underline whitespace-nowrap"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!weather) return null;

  const updatedLabel = new Date(weather.fetchedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-blue-700 shrink-0">
            <CurrentIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {weather.temperatureC}°C
              </span>
              <span className="text-sm font-semibold text-slate-800 truncate">
                {weather.condition || 'Live conditions'} · {placeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 tabular-nums">
              {weather.apparentTemperatureC !== undefined && (
                <span>Feels like {weather.apparentTemperatureC}°C</span>
              )}
              {weather.humidityPct !== undefined && (
                <span className="inline-flex items-center gap-1">
                  <Droplets className="h-3 w-3" />
                  {weather.humidityPct}% humidity
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3 w-3" />
                {weather.windKmh} km/h
              </span>
              {weather.precipitationMm !== undefined &&
                weather.precipitationMm > 0 && (
                  <span>{weather.precipitationMm} mm rain</span>
                )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 tabular-nums">
            Live · {updatedLabel}
          </span>
          {onRefresh && (
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              aria-label={`Refresh weather for ${placeLabel}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {!compact && weather.daily && weather.daily.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 border-t border-slate-200/80 pt-3">
          {weather.daily.slice(0, 7).map((day) => {
            const DayIcon = getWeatherIcon(day.weatherCode);
            const inTrip = isWithinTrip(day.date, tripStartIso, tripDays);
            return (
              <div
                key={day.date}
                className={`rounded-lg border px-2.5 py-2 text-center space-y-1 ${
                  inTrip
                    ? 'border-blue-300 bg-blue-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <p className="text-[11px] font-semibold text-slate-700 truncate">
                  {formatDayShort(day.date)}
                </p>
                <DayIcon className="h-4 w-4 mx-auto text-blue-700" />
                <p className="text-[11px] font-mono tabular-nums text-slate-900 font-semibold">
                  {Math.round(day.tempMaxC)}°{' '}
                  <span className="font-normal text-slate-500">
                    / {Math.round(day.tempMinC)}°
                  </span>
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {day.precipProbPct > 0 ? `${day.precipProbPct}% rain` : day.condition}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
