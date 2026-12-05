import KnowledgeDirectory, { type KnowledgeFilters } from "../_components/knowledge/KnowledgeDirectory";
import { KnowledgePage } from "../_components/knowledge/KnowledgeChrome";
import { knowledgeBase } from "../_data/knowledge";

export default function DirectoryView({ filters }: { filters: KnowledgeFilters }) {
  return (
    <KnowledgePage>
      <main className="knowledge-main">
        <section className="knowledge-hero">
          <p>WORLD PHILOSOPHY KNOWLEDGE BASE</p>
          <h1>从人物出发，沿着概念与文本阅读思想史</h1>
          <div>
            <span><strong>{knowledgeBase.people.length}</strong> 人物</span>
            <span><strong>{knowledgeBase.concepts.length}</strong> 概念</span>
            <span><strong>{knowledgeBase.traditions.length}</strong> 传统</span>
            <span><strong>{knowledgeBase.works.length}</strong> 著作</span>
          </div>
          <p>{knowledgeBase.people.length}人物版本已覆盖多个思想区域。索引条目提供可靠入口，不以简短摘要冒充完整解释；思想关系只有在能够说明证据与传播路径时才会发布。</p>
        </section>
        <KnowledgeDirectory filters={filters} />
      </main>
    </KnowledgePage>
  );
}
