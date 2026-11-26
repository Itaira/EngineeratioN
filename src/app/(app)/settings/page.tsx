import type { Metadata } from "next";
import { he } from "@/i18n/he";
import { subscribePushAction, unsubscribePushAction } from "@/app/actions/push";
import { rebuildTodayAction, rewriteTodayAction, saveCoursesAction, saveMarkersAction, saveSemesterStartAction } from "@/app/actions/settings";
import { logout } from "@/app/login/actions";
import { ScreenTop } from "@/components/keynote/stage";
import { SettingsView, type SettingsCourse } from "@/components/SettingsView";
import { getUsage, MONTHLY_CEILING_USD, ON_DEMAND_DAILY_CAP } from "@/lib/ai/budget";
import { COURSES } from "@/lib/curriculum";
import { markerFor } from "@/lib/curriculum/picker";
import { getDrop, sectionStatuses } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { israelDate, monthKey, shortDay } from "@/lib/time";

// Read the store on every request, and give "Generate today's drop" (an action on this page) the
// same 300 seconds as Today's "Generate now".
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: he.title(he.settings.screen) };

/** `/settings`, reached from the gear on Today. */
export default async function SettingsPage() {
  const store = getStore();
  const today = israelDate();
  const [progress, usage, drop] = await Promise.all([getProgress(store), getUsage(store, monthKey(today)), getDrop(store, today)]);
  const { settings } = progress;

  const mandatory = COURSES.filter((c) => c.kind === "mandatory");
  // Course and topic names in Hebrew, as his syllabi word them.
  const courses: SettingsCourse[] = mandatory.map((c) => ({
    id: c.id,
    name: c.nameHe,
    term: c.term,
    maxUnit: c.maxUnit,
    topics: c.topics.map((t) => ({ unit: t.unit, title: t.titleHe })),
  }));
  const markers = Object.fromEntries(
    mandatory.filter((c) => settings.currentCourseIds.includes(c.id)).map((c) => [c.id, markerFor(c, settings, today)]),
  );

  return (
    <div>
      <header className="pb-6">
        <ScreenTop back={{ href: "/", label: he.common.backToToday }}>
          <span className="text-ink">{he.settings.screen}</span> · {shortDay(today)}
        </ScreenTop>
        <h1 className="mt-5 text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] lg:text-[42px]">{he.settings.screen}</h1>
        <p className="mt-3 max-w-[34ch] text-[17px] leading-snug text-mute">
          <span className="text-ink">{he.settings.leadInk}</span> {he.settings.leadQuiet}
        </p>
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
        onRewrite={rewriteTodayAction}
        vapidPublicKey={process.env.VAPID_PUBLIC_KEY || null}
        onSubscribePush={subscribePushAction}
        onUnsubscribePush={unsubscribePushAction}
        logout={logout}
      />
    </div>
  );
}
