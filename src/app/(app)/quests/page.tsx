import type { Metadata } from "next";
import { he } from "@/i18n/he";
import { setQuestStatusAction } from "@/app/actions/quests";
import { QuestList } from "@/components/QuestList";
import { listQuests } from "@/lib/quests/service";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: he.title(he.quests.screen) };

/** `/quests`: skills and resume quests with a status each, and the resume lines of the finished ones. */
export default async function QuestsPage() {
  return <QuestList quests={await listQuests(getStore())} onSetStatus={setQuestStatusAction} />;
}
