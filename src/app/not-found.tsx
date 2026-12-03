import { PageNotice } from "@/components/zine/SiteHeader";

export default function NotFound() {
  return (
    <PageNotice
      title="That page is not in the issue."
      body="The address does not match a story, a public year, or the front page."
    />
  );
}
