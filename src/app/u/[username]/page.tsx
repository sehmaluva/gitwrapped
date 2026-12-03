import { redirect } from "next/navigation";
import { isGitHubUsername } from "@/lib/validate";

export const dynamic = "force-dynamic";

export default async function PublicUserPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  if (!isGitHubUsername(username)) {
    return (
      <main className="min-h-screen px-6 py-16 max-w-xl">
        <h1 className="display text-6xl leading-[0.9]">That is not a GitHub username.</h1>
      </main>
    );
  }
  redirect(`/u/${username}/${new Date().getUTCFullYear()}`);
}
