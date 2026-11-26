import type { Metadata } from "next";
import { requestTopicAction } from "@/app/actions/map";
import { MapView, type MapCourse } from "@/components/MapView";
import { COURSES } from "@/lib/curriculum";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Map · Engineeration" };

/** `/map`: the whole degree as clusters of topics that light up as lessons are finished. */
export default async function MapPage() {
  const progress = await getProgress(getStore());
  // Only what the Map draws crosses to the client, not each topic's brief and glossary.
  const courses: MapCourse[] = COURSES.map(({ id, name, nameHe, kind, term, topics }) => ({
    id,
    name,
    nameHe,
    kind,
    term,
    topics: topics.map(({ id, title, unit }) => ({ id, title, unit })),
  }));
  return (
    <MapView
      courses={courses}
      topics={progress.topics}
      currentCourseIds={progress.settings.currentCourseIds}
      requestedTopicId={progress.requestedTopicId}
      onRequest={requestTopicAction}
    />
  );
}
