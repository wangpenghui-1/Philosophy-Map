import { parseKnowledgeFilters } from "../../_components/knowledge/KnowledgeDirectory";
import DirectoryView from "../DirectoryView";
export { metadata } from "../page";

export default async function KnowledgeResults({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <DirectoryView filters={parseKnowledgeFilters(await searchParams)} />;
}
