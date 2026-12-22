import { OwnerPlaceholder } from "@/components/shell/placeholder";

// Until a member adds the real page, every /admin/... screen shows who builds it.
export default async function Pending({ params }: PageProps<"/admin/[...slug]">) {
  const { slug } = await params;
  return <OwnerPlaceholder path={`/admin/${slug.join("/")}`} />;
}
