import { redirect } from "next/navigation";
import { PageNotice } from "@/components/zine/SiteHeader";
import { isGitHubUsername } from "@/lib/validate";

export const dynamic = "force-dynamic";

export default async function PublicUserPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  if (!isGitHubUsername(username)) {
    return <PageNotice title="That is not a GitHub username." />;
  }
  redirect(`/u/${username}/${new Date().getUTCFullYear()}`);
}
