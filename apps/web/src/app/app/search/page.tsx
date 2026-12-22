import { SearchScreen } from "@/features/search/search-screen";

export default async function SearchPage({ searchParams }: PageProps<"/app/search">) {
  const { q } = await searchParams;
  const submitted = typeof q === "string" ? q.trim() : "";
  return <SearchScreen key={submitted} submitted={submitted} />;
}
