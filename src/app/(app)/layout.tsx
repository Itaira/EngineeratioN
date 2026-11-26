import { LaunchLayer } from "@/components/keynote/launch";
import { MotionProvider } from "@/components/MotionProvider";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { TabBar } from "@/components/TabBar";

/**
 * The signed-in shell: on a phone one centred column at most 430px wide, clear of the notch at the top
 * and of the fixed tab bar (plus the home indicator) at the bottom. From 1024px the stage opens to
 * 1180px and each screen lays itself out across it (a sticky "stage" column beside its content).
 * The launch layer carries the Spark object from Today into the lesson across the route change.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProvider>
      <RegisterServiceWorker />
      <main className="mx-auto w-full max-w-[430px] px-4 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[calc(6rem+env(safe-area-inset-bottom))] md:max-w-[560px] lg:max-w-[1180px] lg:px-12 lg:pt-10 lg:pb-32">
        {children}
      </main>
      <TabBar />
      <LaunchLayer />
    </MotionProvider>
  );
}
