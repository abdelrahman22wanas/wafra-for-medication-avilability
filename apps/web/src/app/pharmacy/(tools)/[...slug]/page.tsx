import { OwnerPlaceholder } from "@/components/shell/placeholder";

// Until a member adds the real page, every /pharmacy/... tool shows who builds it.
export default async function Pending({ params }: PageProps<"/pharmacy/[...slug]">) {
  const { slug } = await params;
  return <OwnerPlaceholder path={`/pharmacy/${slug.join("/")}`} />;
}
