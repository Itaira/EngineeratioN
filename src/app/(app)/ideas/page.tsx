import type { Metadata } from "next";
import { he } from "@/i18n/he";
import { createIdeaAction, deleteIdeaAction, stressTestIdea, updateIdeaAction } from "@/app/actions/ideas";
import { IdeaEditor } from "@/components/IdeaEditor";
import { listIdeas } from "@/lib/ideas/service";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: he.title(he.ideas.screen) };

/** `/ideas`: the startup notebook, newest first, with each idea's pushback beneath it. */
export default async function IdeasPage() {
  return (
    <IdeaEditor
      ideas={await listIdeas(getStore())}
      onCreate={createIdeaAction}
      onUpdate={updateIdeaAction}
      onDelete={deleteIdeaAction}
      onStressTest={stressTestIdea}
    />
  );
}
