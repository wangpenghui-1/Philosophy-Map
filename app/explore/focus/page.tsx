import AtlasApp from "../../_components/AtlasApp";
export { metadata } from "../page";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const thinker = Array.isArray(params.thinker) ? params.thinker[0] : params.thinker;
  return <AtlasApp initialMode="explore" initialThinkerSlug={thinker} />;
}
