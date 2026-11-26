import { MotionProvider } from "@/components/MotionProvider";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { TabBar } from "@/components/TabBar";

/**
 * The signed-in shell: one centred column at most 430px wide, clear of the notch at the top and
 * of the fixed tab bar (plus the home indicator) at the bottom.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProvider>
      <RegisterServiceWorker />
      <main className="mx-auto w-full max-w-[430px] px-4 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <TabBar />
    </MotionProvider>
  );
}
