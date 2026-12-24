/**
 * Topic-cluster map — hand-curated internal links between the money pages
 * (services), the proof (case studies) and the content (blog). Funnels link
 * equity toward services + local landing pages and gives crawlers a coherent
 * two-cluster (AU / FR) topical graph. Consumed by RelatedLinks.astro, which
 * resolves each ref to a localized label + path and appends the locale's local
 * landing page automatically.
 */
export interface RelatedRef {
  /** 'partner' = an approved external organisation link (src/data/partners.ts). */
  type: 'service' | 'blog' | 'case-study' | 'partner';
  slug: string;
}

/** Service detail → supporting content + proof (+ locale landing, added in component). */
export const serviceRelated: Record<string, RelatedRef[]> = {
  'agentic-automation': [
    { type: 'blog', slug: 'agentic-ai' },
    { type: 'case-study', slug: 'ai-robotics-space-bitcoin-convergence' },
    { type: 'case-study', slug: 'financial-compliance' },
    { type: 'case-study', slug: 'manufacturing-docs' },
  ],
  'document-intelligence': [
    { type: 'blog', slug: 'port-botany-document-flows' },
    { type: 'case-study', slug: 'port-botany-ai-ml' },
    { type: 'case-study', slug: 'manufacturing-docs' },
    { type: 'case-study', slug: 'ai-in-mining-mbsc' },
  ],
  'sql-dashboards': [
    { type: 'case-study', slug: 'retail-sql' },
    { type: 'blog', slug: 'ai-consultancy-australia' },
    { type: 'service', slug: 'data-feature-management' },
  ],
  'mlops-cicd': [
    { type: 'blog', slug: 'mlops-production' },
    { type: 'case-study', slug: 'port-botany-ai-ml' },
    { type: 'case-study', slug: 'healthcare-mlops' },
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'service', slug: 'model-monitoring' },
  ],
  llmops: [
    { type: 'blog', slug: 'llmops-in-production' },
    { type: 'blog', slug: 'llmsecops' },
    { type: 'blog', slug: 'agentic-ai' },
    { type: 'case-study', slug: 'clinical-document-ai' },
    { type: 'service', slug: 'agentic-automation' },
    { type: 'service', slug: 'model-monitoring' },
  ],
  'ai-platform-engineering': [
    { type: 'blog', slug: 'ai-platform-kubernetes' },
    { type: 'case-study', slug: 'ml-deployment-platform' },
    { type: 'case-study', slug: 'signals-fibre-satellites-orbital-compute' },
    { type: 'case-study', slug: 'dram-4f2-cell-architecture' },
    { type: 'service', slug: 'mlops-cicd' },
    { type: 'service', slug: 'model-monitoring' },
  ],
  'model-monitoring': [
    { type: 'blog', slug: 'model-monitoring-drift' },
    { type: 'case-study', slug: 'model-monitoring-logistics' },
    { type: 'case-study', slug: 'ai-in-mining-mbsc' },
    { type: 'service', slug: 'mlops-cicd' },
    { type: 'service', slug: 'llmops' },
  ],
  'data-feature-management': [
    { type: 'blog', slug: 'feature-stores-lineage' },
    { type: 'case-study', slug: 'retail-data-foundation' },
    { type: 'service', slug: 'sql-dashboards' },
    { type: 'service', slug: 'model-monitoring' },
    { type: 'case-study', slug: 'ai-in-mining-mbsc' },
  ],
  'ai-websites': [
    { type: 'blog', slug: 'ai-consultancy-australia' },
    { type: 'service', slug: 'agentic-automation' },
  ],
};

/** Blog post → the service it supports + sibling posts. */
export const blogRelated: Record<string, RelatedRef[]> = {
  'radio-signals-testing-ai': [
    { type: 'service', slug: 'data-feature-management' },
    { type: 'blog', slug: 'feature-stores-lineage' },
    { type: 'case-study', slug: 'signals-fibre-satellites-orbital-compute' },
  ],
  'quantum-computing-explained': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'blog', slug: 'why-memory-density-matters-for-ai' },
    { type: 'blog', slug: 'llmsecops' },
  ],
  'mbsc-australia-partnership': [
    { type: 'case-study', slug: 'ai-in-mining-mbsc' },
    { type: 'partner', slug: 'mbsc-australia-ai' },
    { type: 'partner', slug: 'mbsc-australia-announcement' },
    { type: 'service', slug: 'mlops-cicd' },
  ],
  'llmops-in-production': [
    { type: 'service', slug: 'llmops' },
    { type: 'blog', slug: 'llmsecops' },
  ],
  'ai-platform-kubernetes': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'blog', slug: 'mlops-production' },
  ],
  'model-monitoring-drift': [
    { type: 'service', slug: 'model-monitoring' },
    { type: 'blog', slug: 'feature-stores-lineage' },
  ],
  'feature-stores-lineage': [
    { type: 'service', slug: 'data-feature-management' },
    { type: 'blog', slug: 'model-monitoring-drift' },
    { type: 'blog', slug: 'radio-signals-testing-ai' },
  ],
  'agentic-ai': [
    { type: 'service', slug: 'agentic-automation' },
    { type: 'blog', slug: 'mlops-production' },
  ],
  'gdpr-ai': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'blog', slug: 'llmsecops' },
  ],
  'mlops-production': [
    { type: 'service', slug: 'mlops-cicd' },
    { type: 'blog', slug: 'llmsecops' },
  ],
  'llmsecops': [
    { type: 'service', slug: 'mlops-cicd' },
    { type: 'blog', slug: 'mlops-production' },
  ],
  'ai-consultancy-australia': [
    { type: 'service', slug: 'agentic-automation' },
    { type: 'blog', slug: 'agentic-ai' },
  ],
  'pulse-clinical-ai': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'case-study', slug: 'healthcare-burden' },
  ],
  'ai-automation-australian-smes': [
    { type: 'service', slug: 'agentic-automation' },
    { type: 'case-study', slug: 'port-botany-ai-ml' },
  ],
  'eu-ai-act-gdpr-sme-roadmap': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'blog', slug: 'gdpr-ai' },
  ],
  'why-memory-density-matters-for-ai': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'case-study', slug: 'dram-4f2-cell-architecture' },
    { type: 'service', slug: 'llmops' },
  ],
  'where-ai-runs-fibre-satellite-orbit': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'case-study', slug: 'signals-fibre-satellites-orbital-compute' },
    { type: 'service', slug: 'model-monitoring' },
  ],
  'ai-control-plane-robots-satellites-payments': [
    { type: 'case-study', slug: 'ai-robotics-space-bitcoin-convergence' },
    { type: 'service', slug: 'agentic-automation' },
    { type: 'blog', slug: 'agentic-ai' },
  ],
  'port-botany-document-flows': [
    { type: 'case-study', slug: 'port-botany-ai-ml' },
    { type: 'service', slug: 'document-intelligence' },
  ],
  'choosing-ai-consultancy-sydney': [
    { type: 'case-study', slug: 'financial-compliance' },
    { type: 'blog', slug: 'ai-consultancy-australia' },
  ],
};

/** Case study → the service that delivered it + a sibling study. */
export const caseStudyRelated: Record<string, RelatedRef[]> = {
  'ai-in-mining-mbsc': [
    { type: 'service', slug: 'model-monitoring' },
    { type: 'service', slug: 'document-intelligence' },
    { type: 'blog', slug: 'mbsc-australia-partnership' },
    { type: 'partner', slug: 'mbsc-australia-ai' },
    { type: 'case-study', slug: 'satellite-link-monitoring' },
  ],
  'dram-4f2-cell-architecture': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'blog', slug: 'why-memory-density-matters-for-ai' },
    { type: 'service', slug: 'llmops' },
    { type: 'case-study', slug: 'signals-fibre-satellites-orbital-compute' },
    { type: 'case-study', slug: 'ml-deployment-platform' },
  ],
  'signals-fibre-satellites-orbital-compute': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'blog', slug: 'where-ai-runs-fibre-satellite-orbit' },
    { type: 'case-study', slug: 'satellite-link-monitoring' },
    { type: 'case-study', slug: 'ai-robotics-space-bitcoin-convergence' },
    { type: 'blog', slug: 'radio-signals-testing-ai' },
  ],
  'satellite-link-monitoring': [
    { type: 'service', slug: 'model-monitoring' },
    { type: 'case-study', slug: 'signals-fibre-satellites-orbital-compute' },
    { type: 'blog', slug: 'model-monitoring-drift' },
  ],
  'ai-robotics-space-bitcoin-convergence': [
    { type: 'service', slug: 'agentic-automation' },
    { type: 'blog', slug: 'ai-control-plane-robots-satellites-payments' },
    { type: 'service', slug: 'llmops' },
    { type: 'case-study', slug: 'port-botany-ai-ml' },
  ],
  'clinical-document-ai': [
    { type: 'service', slug: 'llmops' },
    { type: 'blog', slug: 'llmops-in-production' },
  ],
  'ml-deployment-platform': [
    { type: 'service', slug: 'ai-platform-engineering' },
    { type: 'blog', slug: 'ai-platform-kubernetes' },
  ],
  'model-monitoring-logistics': [
    { type: 'service', slug: 'model-monitoring' },
    { type: 'blog', slug: 'model-monitoring-drift' },
  ],
  'retail-data-foundation': [
    { type: 'service', slug: 'data-feature-management' },
    { type: 'blog', slug: 'feature-stores-lineage' },
  ],
  'port-botany-ai-ml': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'blog', slug: 'port-botany-document-flows' },
    { type: 'service', slug: 'mlops-cicd' },
  ],
  'admin-burden-evidence': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'case-study', slug: 'healthcare-burden' },
  ],
  'healthcare-burden': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'blog', slug: 'pulse-clinical-ai' },
  ],
  'financial-compliance': [
    { type: 'service', slug: 'agentic-automation' },
    { type: 'blog', slug: 'gdpr-ai' },
  ],
  'manufacturing-docs': [
    { type: 'service', slug: 'document-intelligence' },
    { type: 'case-study', slug: 'admin-burden-evidence' },
  ],
  'healthcare-mlops': [
    { type: 'service', slug: 'mlops-cicd' },
    { type: 'blog', slug: 'mlops-production' },
  ],
  'retail-sql': [
    { type: 'service', slug: 'sql-dashboards' },
    { type: 'blog', slug: 'ai-consultancy-australia' },
  ],
};
