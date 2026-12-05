import type { Metadata } from "next";
import { parseKnowledgeFilters } from "../_components/knowledge/KnowledgeDirectory";
import DirectoryView from "./DirectoryView";

export const metadata: Metadata = {
  title: "世界哲学知识库",
  description: "按人物、概念、思想传统与著作浏览世界思想史，追踪有来源支持的思想关系。",
};

export default function KnowledgeDirectoryPage() {
  return <DirectoryView filters={parseKnowledgeFilters({})} />;
}
