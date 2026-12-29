import { useEffect, useState } from 'react';
import { Bell, Bookmark, RefreshCw, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CURATED_PACKAGES,
  DESTINATIONS_META,
  createFreshTripParams,
  formatTripMoney,
} from '../data/catalog';
import { getDestinationImage } from '../data/photos';
import {
  formatTripDate,
  requestLiveImages,
  requestTripPlan,
} from '../lib/api';
import type {
  SavedTripRecord,
  TrackedPriceRoute,
  TripParams,
  TripResult,
} from '../types/trip';
import { PriceSparkline } from './PriceSparkline';

interface SavedTripsViewProps {
  savedIds: string[];
  savedTrips: SavedTripRecord[];
  trackedRoutes: TrackedPriceRoute[];
  onRefreshTrackedRoute: (routeId: string) => Promise<TripResult>;
  onRemoveTrackedRoute: (routeId: string) => void;
  onToggleSave: (id: string) => void;
  onRemoveSavedTrip: (id: string) => void;
  onSelectTrip: (result: TripResult) => void;
  onOpenPlanner: (params?: TripParams) => void;
  onExplore: () => void;
}

export function SavedTripsView({
  savedIds,
  savedTrips,
  trackedRoutes,
  onRefreshTrackedRoute,
  onRemoveTrackedRoute,
  onToggleSave,
  onRemoveSavedTrip,
  onSelectTrip,
  onOpenPlanner,
  onExplore,
}: SavedTripsViewProps) {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveImages, setLiveImages] = useState<Record<string, string>>({});

  const savedPackages = CURATED_PACKAGES.filter((pkg) =>
    savedIds.includes(`pkg-${pkg.id}`)
  );
  const savedDestinations = Object.keys(DESTINATIONS_META).filter((city) =>
    savedIds.includes(city)
  );

  useEffect(() => {
    const titles = [
      ...savedPackages.map((p) => p.wikiTitle),
      ...savedDestinations.map((c) => DESTINATIONS_META[c].wikiTitle),
    ];
    if (titles.length) {
      requestLiveImages(titles)
        .then(setLiveImages)
        .catch(() => {
          // Fallback to local photos cleanly
        });
    }
  }, [savedIds.length]);

  const handleOpenSaved = async (key: string, params: TripParams) => {
    setOpeningId(key);
    setError(null);
    try {
      const result = await requestTripPlan(params, undefined, {
        livePricing: true,
        liveImages: true,
      });
      onSelectTrip(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to open saved trip.'
      );
    } finally {
      setOpeningId(null);
    }
  };

  const handleRefreshOne = async (routeId: string) => {
    setRefreshingId(routeId);
    setError(null);
    try {
      await onRefreshTrackedRoute(routeId);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to refresh tracked price.'
      );
    } finally {
      setRefreshingId(null);
    }
  };

  const handleRefreshAll = async () => {
    if (!trackedRoutes.length) return;
    setRefreshingAll(true);
    setError(null);
    try {
      for (const route of trackedRoutes) {
        await onRefreshTrackedRoute(route.id);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Some tracked prices could not refresh.'
      );
    } finally {
      setRefreshingAll(false);
    }
  };

  const totalSaved =
    savedTrips.length + savedPackages.length + savedDestinations.length + trackedRoutes.length;

  if (totalSaved === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Bookmark className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Saved Trips
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          Save any active trip in My Trip, enable live price tracking, or
          bookmark states and packages from Explore to compare routes anytime.
        </p>
        <button
          type="button"
          onClick={onExplore}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Browse all-India trips
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-blue-700">Bookmarks &amp; Price Watch</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
          Saved Trips ({totalSaved})
        </h1>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {trackedRoutes.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Tracked Routes &amp; Price Alerts ({trackedRoutes.length})
              </h2>
            </div>
            <button
              type="button"
              disabled={refreshingAll}
              onClick={() => void handleRefreshAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingAll ? 'animate-spin' : ''}`}
              />
              <span>{refreshingAll ? 'Refreshing...' : 'Refresh all prices'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trackedRoutes.map((route) => {
              const snaps = route.snapshots;
              const latest = snaps[snaps.length - 1]?.totalInr ?? route.lastResult.b.total;
              const first = snaps[0]?.totalInr ?? latest;
              const delta = latest - first;
              const hitTarget = latest <= route.targetPriceInr;
              const fmt = (v: number) =>
                formatTripMoney(v, route.params.currency, route.lastResult.rate);

              return (
                <article
                  key={route.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatTripDate(route.params.start, 0)} · {route.params.days} days ·{' '}
                        {route.params.travelers} pax · {route.params.stay}
                      </p>
                      <h3 className="text-base font-bold text-slate-900">
                        {route.params.origin} → {route.params.dest}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold font-mono tabular-nums text-slate-900">
                        {fmt(latest)}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Target {fmt(route.targetPriceInr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {hitTarget && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">
                        Target reached
                      </span>
                    )}
                    {delta !== 0 && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                          delta < 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {delta < 0 ? (
                          <TrendingDown className="h-3.5 w-3.5" />
                        ) : (
                          <TrendingUp className="h-3.5 w-3.5" />
                        )}
                        {delta < 0 ? `-${fmt(Math.abs(delta))}` : `+${fmt(delta)}`} since start
                      </span>
                    )}
                    <span className="text-slate-400 tabular-nums">
                      Checked{' '}
                      {new Date(route.lastCheckedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <PriceSparkline
                    snapshots={snaps}
                    targetPriceInr={route.targetPriceInr}
                    height={40}
                  />

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTrip(route.lastResult)}
                        className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                      >
                        Open itinerary
                      </button>
                      <button
                        type="button"
                        disabled={refreshingId === route.id || refreshingAll}
                        onClick={() => void handleRefreshOne(route.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${refreshingId === route.id ? 'animate-spin' : ''}`}
                        />
                        <span>Check now</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveTrackedRoute(route.id)}
                      aria-label={`Stop tracking ${route.params.origin} to ${route.params.dest}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {savedTrips.map((record) => {
          const t = record.trip;
          const fallbackImg = getDestinationImage(t.p.dest);
          const img = t.heroImage || fallbackImg;
          return (
            <article
              key={record.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={img}
                  alt={`${t.p.origin} to ${t.p.dest}`}
                  onError={(e) => {
                    if (e.currentTarget.dataset.fbApplied) return;
                    e.currentTarget.dataset.fbApplied = '1';
                    e.currentTarget.src = fallbackImg;
                  }}
                  className="h-44 w-full object-cover"
                />
                <div className="p-5 space-y-2">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatTripDate(t.p.start, 0)} · {t.p.days} days ·{' '}
                    {t.p.travelers}{' '}
                    {t.p.travelers === 1 ? 'traveler' : 'travelers'}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t.p.origin} → {t.p.dest}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {t.h.pick.type} · {t.t.pick.mode} ·{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {formatTripMoney(t.b.total, t.p.currency, t.rate)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectTrip(t)}
                    className="rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    Open itinerary
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPlanner(t.p)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Customize
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveSavedTrip(record.id)}
                  aria-label={`Remove ${t.p.origin} to ${t.p.dest} from saved trips`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
        {savedPackages.map((pkg) => {
          const key = `pkg-${pkg.id}`;
          const params: TripParams = {
            ...createFreshTripParams(),
            dest: pkg.dest,
            days: pkg.days,
            stay: pkg.stay,
            transport: pkg.transport,
            interests: pkg.interests,
            pace: pkg.theme === 'Slow travel' ? 'Relaxed' : 'Balanced',
          };
          const rawImg = liveImages[pkg.wikiTitle];
          const img = rawImg
            ? rawImg.startsWith('/api/photo?') && !rawImg.includes('&fb=')
              ? `${rawImg}&fb=${encodeURIComponent(pkg.image)}`
              : rawImg
            : pkg.image;

          return (
            <article
              key={key}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={img}
                  alt={pkg.title}
                  onError={(e) => {
                    if (e.currentTarget.dataset.fbApplied) return;
                    e.currentTarget.dataset.fbApplied = '1';
                    e.currentTarget.src = pkg.image;
                  }}
                  className="h-44 w-full object-cover"
                />
                <div className="p-5 space-y-2">
                  <p className="text-xs text-slate-500">
                    {pkg.stateName} · {pkg.theme} · {pkg.days} days
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {pkg.title}
                  </h2>
                  <p className="text-sm text-slate-600">{pkg.summary}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={openingId === key}
                    onClick={() => void handleOpenSaved(key, params)}
                    className="rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                  >
                    {openingId === key ? 'Opening...' : 'Open itinerary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPlanner(params)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Customize
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSave(key)}
                  aria-label={`Remove ${pkg.title} from saved trips`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}

        {savedDestinations.map((city) => {
          const meta = DESTINATIONS_META[city];
          const params: TripParams = {
            ...createFreshTripParams(),
            dest: city,
          };
          const fallbackImg = getDestinationImage(city);
          const rawImg = liveImages[meta.wikiTitle];
          const img = rawImg
            ? rawImg.startsWith('/api/photo?') && !rawImg.includes('&fb=')
              ? `${rawImg}&fb=${encodeURIComponent(fallbackImg)}`
              : rawImg
            : fallbackImg;

          return (
            <article
              key={city}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={img}
                  alt={city}
                  onError={(e) => {
                    if (e.currentTarget.dataset.fbApplied) return;
                    e.currentTarget.dataset.fbApplied = '1';
                    e.currentTarget.src = fallbackImg;
                  }}
                  className="h-44 w-full object-cover"
                />
                <div className="p-5 space-y-2">
                  <p className="text-xs text-slate-500">
                    {meta.state} · {meta.region} · {meta.category}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">{city}</h2>
                  <p className="text-sm text-slate-600">{meta.summary}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => onOpenPlanner(params)}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Plan {city} trip
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(city)}
                  aria-label={`Remove ${city} from saved trips`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
