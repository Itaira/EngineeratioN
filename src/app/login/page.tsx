import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Engineeration" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-8 bg-[#0B0F1A] px-6 text-[#F5F7FA]">
      <h1 className="text-3xl font-semibold tracking-tight">Engineeration</h1>
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </main>
  );
}
