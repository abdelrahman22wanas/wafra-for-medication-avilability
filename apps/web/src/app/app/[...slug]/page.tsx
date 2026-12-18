import { OwnerPlaceholder } from "@/components/shell/placeholder";

// Until a member adds the real page, every /app/... screen shows who builds it.
export default async function Pending({ params }: PageProps<"/app/[...slug]">) {
  const { slug } = await params;
  return <OwnerPlaceholder path={`/app/${slug.join("/")}`} />;
}
