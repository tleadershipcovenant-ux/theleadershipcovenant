import SummitCmsEditor from "@/components/admin/SummitCmsEditor";
import { getCmsPage } from "@/lib/firebase-cms";
import { normalizeSummitCms } from "@/content/summit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CmsEventPage() {
  const cmsRecord = await getCmsPage("summit");
  const raw = cmsRecord?.content || {};
  const initialContent = normalizeSummitCms(raw);
  const initialVisible = raw._visible !== false;

  return (
    <SummitCmsEditor
      initialContent={initialContent}
      initialVisible={initialVisible}
    />
  );
}
