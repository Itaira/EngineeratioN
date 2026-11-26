import type { Metadata } from "next";
import Link from "next/link";
import { subscribePushAction, unsubscribePushAction } from "@/app/actions/push";
import { rebuildTodayAction, saveCoursesAction, saveMarkersAction, saveSemesterStartAction } from "@/app/actions/settings";
import { logout } from "@/app/login/actions";
import { SettingsView, type SettingsCourse } from "@/components/SettingsView";
import { getUsage, MONTHLY_CEILING_USD, ON_DEMAND_DAILY_CAP } from "@/lib/ai/budget";
import { COURSES } from "@/lib/curriculum";
import { markerFor } from "@/lib/curriculum/picker";
import { getDrop, sectionStatuses } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { israelDate, monthKey } from "@/lib/time";

// Read the store on every request, and give "Generate today's drop" (an action on this page) the
// same 300 seconds as Today's "Generate now".
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: "Settings · Engineeration" };

/** `/settings`, reached from the gear on Today. */
export default async function SettingsPage() {
  const store = getStore();
  const today = israelDate();
  const [progress, usage, drop] = await Promise.all([getProgress(store), getUsage(store, monthKey(today)), getDrop(store, today)]);
  const { settings } = progress;

  const mandatory = COURSES.filter((c) => c.kind === "mandatory");
  const courses: SettingsCourse[] = mandatory.map((c) => ({
    id: c.id,
    name: c.name,
    term: c.term,
    maxUnit: c.maxUnit,
    topics: c.topics.map((t) => ({ unit: t.unit, title: t.title })),
  }));
  const markers = Object.fromEntries(
    mandatory.filter((c) => settings.currentCourseIds.includes(c.id)).map((c) => [c.id, markerFor(c, settings, today)]),
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to Today"
          className="press grid size-11 place-items-center rounded-full bg-white/5 text-ink/70 hover:bg-white/10 hover:text-ink"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="font-display text-[32px] leading-none font-bold tracking-tight">Settings</h1>
      </header>
      <SettingsView
        courses={courses}
        currentCourseIds={settings.currentCourseIds}
        markers={markers}
        markerSetOn={Object.fromEntries(Object.entries(settings.markers).map(([id, m]) => [id, m.setOn]))}
        semesterStart={settings.semesterStart}
        spend={{
          costUsd: usage.costUsd,
          ceilingUsd: MONTHLY_CEILING_USD,
          onDemandToday: usage.onDemandByDay[today] ?? 0,
          dailyCap: ON_DEMAND_DAILY_CAP,
        }}
        dropSections={sectionStatuses(drop)}
        onSaveCourses={saveCoursesAction}
        onSaveMarkers={saveMarkersAction}
        onSaveSemesterStart={saveSemesterStartAction}
        onRebuild={rebuildTodayAction}
        vapidPublicKey={process.env.VAPID_PUBLIC_KEY || null}
        onSubscribePush={subscribePushAction}
        onUnsubscribePush={unsubscribePushAction}
        logout={logout}
      />
    </div>
  );
}
