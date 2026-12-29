import { useEffect, useRef, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AiPlannerView } from './components/AiPlannerView';
import { BrandLogo } from './components/BrandLogo';
import { ExploreView } from './components/ExploreView';
import { MyTripView } from './components/MyTripView';
import { SavedTripsView } from './components/SavedTripsView';
import { type DashboardTab, Sidebar } from './components/Sidebar';
import { TripPlannerModal } from './components/TripPlannerModal';
import { requestPriceCheck, requestTripPlan, snapshotFromTrip, getRouteTrackId } from './lib/api';
import type {
  AgentChatMessage,
  ChangeHistoryItem,
  SavedTripRecord,
  TrackedPriceRoute,
  TripParams,
  TripResult,
} from './types/trip';

function getTripSaveId(trip: TripResult): string {
  return getRouteTrackId(trip.p);
}

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const TAB_TITLES: Record<DashboardTab, string> = {
  explore: 'Explore India',
  'my-trip': 'My Trip',
  'ai-planner': 'Ask Takeaway',
  saved: 'Saved Trips',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('explore');
  const [activeTrip, setActiveTrip] = useState<TripResult | null>(() =>
    loadStorage<TripResult | null>('hum.trip', null)
  );
  const [history, setHistory] = useState<ChangeHistoryItem[]>(() =>
    loadStorage<ChangeHistoryItem[]>('hum.history', [])
  );
  const [agentMessages, setAgentMessages] = useState<AgentChatMessage[]>(() =>
    loadStorage<AgentChatMessage[]>('hum.agent', [])
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadStorage<string[]>('hum.saved', [])
  );
  const [savedTrips, setSavedTrips] = useState<SavedTripRecord[]>(() =>
    loadStorage<SavedTripRecord[]>('hum.savedTrips', [])
  );
  const [trackedRoutes, setTrackedRoutes] = useState<TrackedPriceRoute[]>(() =>
    loadStorage<TrackedPriceRoute[]>('hum.tracked', [])
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerSeed, setPlannerSeed] = useState<TripParams | undefined>(
    undefined
  );

  useEffect(() => {
    try {
      localStorage.setItem('hum.trip', JSON.stringify(activeTrip));
      localStorage.setItem('hum.history', JSON.stringify(history));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [activeTrip, history]);

  useEffect(() => {
    try {
      localStorage.setItem('hum.agent', JSON.stringify(agentMessages));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [agentMessages]);

  useEffect(() => {
    try {
      localStorage.setItem('hum.saved', JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('hum.savedTrips', JSON.stringify(savedTrips));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedTrips]);

  useEffect(() => {
    try {
      localStorage.setItem('hum.tracked', JSON.stringify(trackedRoutes));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [trackedRoutes]);

  const recordSnapshotIfTracked = (tripResult: TripResult) => {
    const id = getRouteTrackId(tripResult.p);
    const snap = snapshotFromTrip(tripResult);
    setTrackedRoutes((prev) =>
      prev.map((route) => {
        if (route.id !== id) return route;
        const last = route.snapshots[route.snapshots.length - 1];
        const nextSnaps =
          last && last.ts === snap.ts
            ? route.snapshots
            : [...route.snapshots, snap].slice(-30);
        return {
          ...route,
          lastCheckedAt: snap.ts,
          lastResult: tripResult,
          snapshots: nextSnaps,
        };
      })
    );
  };

  const handleToggleTrackRoute = (tripToTrack: TripResult) => {
    const id = getRouteTrackId(tripToTrack.p);
    setTrackedRoutes((prev) => {
      if (prev.some((r) => r.id === id)) {
        return prev.filter((r) => r.id !== id);
      }
      const snap = snapshotFromTrip(tripToTrack);
      const targetInr = Math.max(
        1000,
        Math.round((tripToTrack.p.budget / (tripToTrack.rate || 1)) * 0.95)
      );
      return [
        {
          id,
          params: tripToTrack.p,
          stateName: tripToTrack.stateName || 'India',
          targetPriceInr: targetInr,
          createdAt: snap.ts,
          lastCheckedAt: snap.ts,
          snapshots: [snap],
          lastResult: tripToTrack,
        },
        ...prev,
      ];
    });
  };

  const handleUpdateTargetPrice = (routeId: string, targetPriceInr: number) => {
    if (!Number.isFinite(targetPriceInr) || targetPriceInr <= 0) return;
    setTrackedRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId ? { ...r, targetPriceInr: Math.round(targetPriceInr) } : r
      )
    );
  };

  const handleRefreshTrackedRoute = async (routeId: string): Promise<TripResult> => {
    const target = trackedRoutes.find((r) => r.id === routeId);
    if (!target) {
      throw new Error('Tracked route not found.');
    }
    const fresh = await requestPriceCheck(target.params);
    const snap = snapshotFromTrip(fresh);
    setTrackedRoutes((prev) =>
      prev.map((route) => {
        if (route.id !== routeId) return route;
        return {
          ...route,
          lastCheckedAt: snap.ts,
          lastResult: fresh,
          snapshots: [...route.snapshots, snap].slice(-30),
        };
      })
    );
    if (activeTrip && getRouteTrackId(activeTrip.p) === routeId) {
      setActiveTrip((prev) =>
        prev
          ? {
              ...fresh,
              heroImage: prev.heroImage || fresh.heroImage,
              gallery: prev.gallery || fresh.gallery,
            }
          : fresh
      );
    }
    return fresh;
  };

  const handleRemoveTrackedRoute = (routeId: string) => {
    setTrackedRoutes((prev) => prev.filter((r) => r.id !== routeId));
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleSaveTrip = (tripToSave: TripResult) => {
    const id = getTripSaveId(tripToSave);
    setSavedTrips((prev) => {
      if (prev.some((item) => item.id === id)) {
        return prev.filter((item) => item.id !== id);
      }
      return [
        {
          id,
          savedAt: new Date().toISOString(),
          trip: tripToSave,
        },
        ...prev,
      ];
    });
  };

  const handleRemoveSavedTrip = (id: string) => {
    setSavedTrips((prev) => prev.filter((item) => item.id !== id));
  };

  const handleOpenPlanner = (params?: TripParams) => {
    setPlannerSeed(params);
    setPlannerOpen(true);
  };

  const handleTripGenerated = (result: TripResult) => {
    setActiveTrip(result);
    recordSnapshotIfTracked(result);
    setHistory([]);
    setPlannerOpen(false);
    setActiveTab('my-trip');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const didSyncCachedTrip = useRef(false);

  useEffect(() => {
    if (didSyncCachedTrip.current || !activeTrip?.p) return;
    didSyncCachedTrip.current = true;
    requestTripPlan(activeTrip.p, undefined, {
      livePricing: true,
      liveImages: true,
    })
      .then((fresh) => {
        setActiveTrip(fresh);
        recordSnapshotIfTracked(fresh);
      })
      .catch(() => {
        // Keep existing cached trip if network refresh fails
      });
  }, []);

  const handleAiTripUpdated = (
    nextTrip: TripResult,
    historyItem?: ChangeHistoryItem
  ) => {
    setActiveTrip(nextTrip);
    recordSnapshotIfTracked(nextTrip);
    if (historyItem) {
      setHistory((prev) => [...prev, historyItem]);
    }
  };

  const breadcrumb =
    activeTab === 'my-trip' && activeTrip
      ? `Takeaway / My Trip / ${activeTrip.p.origin} → ${activeTrip.p.dest}`
      : `Takeaway / ${TAB_TITLES[activeTab]}`;

  const activeTracked = activeTrip
    ? trackedRoutes.find((r) => r.id === getRouteTrackId(activeTrip.p)) || null
    : null;

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeTrip={activeTrip}
        savedCount={savedTrips.length + savedIds.length + trackedRoutes.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb — Spacer — 1 Primary Action */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="lg:hidden shrink-0">
              <BrandLogo compact />
            </span>
            <span className="truncate text-sm font-medium text-slate-600">
              {breadcrumb}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleOpenPlanner(activeTrip?.p)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Plan New Trip</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'explore' && (
            <ExploreView
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onOpenPlanner={handleOpenPlanner}
              onSelectTrip={handleTripGenerated}
            />
          )}

          {activeTab === 'my-trip' && (
            <MyTripView
              trip={activeTrip}
              isSaved={Boolean(
                activeTrip &&
                  savedTrips.some((s) => s.id === getTripSaveId(activeTrip))
              )}
              trackedRoute={activeTracked}
              onToggleTrack={() => activeTrip && handleToggleTrackRoute(activeTrip)}
              onUpdateTargetPrice={(targetInr) =>
                activeTracked && handleUpdateTargetPrice(activeTracked.id, targetInr)
              }
              onRefreshLivePrice={async () => {
                if (!activeTrip) return;
                if (activeTracked) {
                  await handleRefreshTrackedRoute(activeTracked.id);
                } else {
                  const fresh = await requestPriceCheck(activeTrip.p);
                  setActiveTrip((prev) =>
                    prev
                      ? {
                          ...fresh,
                          heroImage: prev.heroImage || fresh.heroImage,
                          gallery: prev.gallery || fresh.gallery,
                        }
                      : fresh
                  );
                }
              }}
              onToggleSave={() => activeTrip && handleToggleSaveTrip(activeTrip)}
              onTripUpdated={handleAiTripUpdated}
              onOpenPlanner={handleOpenPlanner}
              onOpenAi={() => setActiveTab('ai-planner')}
            />
          )}

          {activeTab === 'ai-planner' && (
            <AiPlannerView
              trip={activeTrip}
              history={history}
              messages={agentMessages}
              onMessagesChange={setAgentMessages}
              onTripUpdated={handleAiTripUpdated}
              onOpenPlanner={handleOpenPlanner}
              onOpenMyTrip={() => setActiveTab('my-trip')}
            />
          )}

          {activeTab === 'saved' && (
            <SavedTripsView
              savedIds={savedIds}
              savedTrips={savedTrips}
              trackedRoutes={trackedRoutes}
              onRefreshTrackedRoute={handleRefreshTrackedRoute}
              onRemoveTrackedRoute={handleRemoveTrackedRoute}
              onToggleSave={handleToggleSave}
              onRemoveSavedTrip={handleRemoveSavedTrip}
              onSelectTrip={handleTripGenerated}
              onOpenPlanner={handleOpenPlanner}
              onExplore={() => setActiveTab('explore')}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-8 py-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
          <span>Takeaway · Pan-India Travel Planner</span>
          <span>All 28 states &amp; 8 UTs + live search across India · Open-Meteo &amp; FX</span>
        </footer>
      </div>

      <TripPlannerModal
        key={plannerOpen ? JSON.stringify(plannerSeed || 'fresh') : 'closed'}
        initialParams={plannerSeed}
        isOpen={plannerOpen}
        onClose={() => setPlannerOpen(false)}
        onGenerated={handleTripGenerated}
      />
    </div>
  );
}
