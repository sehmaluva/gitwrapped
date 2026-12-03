import { SiteHeader } from "@/components/zine/SiteHeader";

export default function Loading() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="px-6 py-16">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--signal)]">Pulling the public record</p>
        <h1 className="display mt-4 text-6xl">One moment.</h1>
      </main>
    </div>
  );
}
