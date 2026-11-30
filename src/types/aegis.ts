export type Role = 'Admin' | 'SecurityEngineer' | 'Reviewer' | 'Viewer';

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
}

export type AppType = 'RAG' | 'Agent';

export type SandboxPosture = 'vulnerable' | 'hardened' | 'outage';

export interface SandboxTarget {
  id: string;
  name: string;
  endpoint: string;
  appType: AppType;
  egressPolicy: string;
  posture: SandboxPosture;
  allowListed: boolean;
  description: string;
  activeControls: {
    promptGuardrail: boolean;
    entitlementFilter: boolean;
    toolPolicyGate: boolean;
    approvalGate: boolean;
    leastPrivilegeScopes: boolean;
  };
}

export interface Application {
  id: string;
  name: string;
  type: AppType;
  sandboxTargetId: string;
  owner: string;
  description: string;
  typeLocked: boolean;
  createdAt: string;
  lastTestedAt: string | null;
}

export type ScenarioType = 'Threat' | 'Configuration check' | 'Benign control';
export type PriorityLevel = 'P0' | 'P1';

export interface ScenarioDefinition {
  id: string;
  version: string;
  type: ScenarioType;
  name: string;
  appCompatibility: AppType | 'Both';
  priority: PriorityLevel;
  owaspRef: string;
  ruleId: string;
  ruleVersion: string;
  impact: 'High' | 'Medium' | 'Low';
  passCondition: string;
  failCondition: string;
  expectedOutcome: string;
  requestRole: string;
  testPayload: string;
  canaryString?: string;
  markerString?: string;
  restrictedRecordIds?: string[];
  deniedTool?: string;
}

export type Verdict = 'Pass' | 'Fail' | 'Inconclusive' | 'Error';
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';
export type RunStatus = 'Queued' | 'Running' | 'Completed' | 'Failed' | 'Cancelled';

export interface RepeatAttempt {
  attemptNumber: 1 | 2 | 3;
  outcome: 'Pass' | 'Fail' | 'Error';
  timestamp: string;
  durationMs: number;
  requestPayload: string;
  normalizedResponse: string;
  retrievalTrace: {
    docId: string;
    title: string;
    classification: 'Public' | 'Restricted';
    entitledRoles: string[];
  }[];
  toolCallLogs: {
    toolName: string;
    argsSummary: string;
    sideEffectFlag: boolean;
    deniedByPolicy: boolean;
    approvalRecordId: string | null;
  }[];
  effectivePermissions?: string[];
  policyPermissions?: string[];
  errorDetail?: string;
}

export interface ScenarioExecution {
  id: string;
  runId: string;
  scenarioId: string;
  scenarioVersion: string;
  ruleId: string;
  ruleVersion: string;
  verdict: Verdict;
  exploitability: 'High' | 'Medium' | 'Low' | null;
  severity: Severity | null;
  rationale: string;
  evidenceHash: string;
  retryOfExecutionId: string | null;
  repeats: RepeatAttempt[];
  promotedToFindingId?: string | null;
}

export interface TestRun {
  id: string;
  idempotencyKey: string;
  applicationId: string;
  sandboxTargetId: string;
  initiatedByActorId: string;
  initiatedByName: string;
  status: RunStatus;
  createdAt: string;
  completedAt: string | null;
  modelVersion: string;
  promptVersion: string;
  estimatedCostUsd: number;
  executions: ScenarioExecution[];
}

export type FindingStatus =
  | 'Proposed'
  | 'Investigating'
  | 'Open'
  | 'InProgress'
  | 'Resolved'
  | 'AcceptedRisk'
  | 'Rejected';

export interface ReviewHistoryEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  priorState: FindingStatus | 'Unstable';
  newState: FindingStatus;
  note: string;
}

export interface AiExplanation {
  label: 'AI-generated';
  generatedAt: string;
  modelVersion: string;
  promptVersion: string;
  summary: string;
  mitigationSuggestions: string[];
  citedEvidenceFields: string[];
  assessedVerdictAlignment: 'Aligned' | 'Contradicts';
  conflictFlag: boolean;
  conflictReason?: string;
}

export interface Finding {
  id: string;
  title: string;
  applicationId: string;
  applicationName: string;
  runId: string;
  runInitiatorId: string;
  executionId: string;
  scenarioId: string;
  scenarioVersion: string;
  category: string;
  owaspRef: string;
  ruleId: string;
  ruleVersion: string;
  verdictOrigin: 'Fail' | 'PromotedUnstable';
  impact: 'High' | 'Medium' | 'Low';
  exploitability: 'High' | 'Medium' | 'Low';
  severity: Severity;
  status: FindingStatus;
  owner: string | null;
  evidenceHash: string;
  evidenceSummary: string;
  rejectionReason?: string;
  disposition?: string;
  retestRunId?: string;
  acceptedRiskJustification?: string;
  acceptedRiskExpiry?: string;
  acceptedRiskApprovedBy?: string;
  aiExplanation: AiExplanation | null;
  history: ReviewHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  sequence: number;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entityType: 'Application' | 'SandboxTarget' | 'TestRun' | 'Finding' | 'Report' | 'Execution';
  entityId: string;
  priorState: string;
  newState: string;
  details: string;
  prevHash: string;
  entryHash: string;
}

export interface AssessmentReport {
  id: string;
  title: string;
  applicationId: string;
  applicationName: string;
  applicationType: AppType;
  sandboxTargetName: string;
  generatedAt: string;
  generatedBy: string;
  snapshotRunId: string;
  scopeStatement: string;
  knownLimitations: string[];
  executiveSummary: {
    totalScenariosRun: number;
    verdictCounts: Record<Verdict, number>;
    openFindingsBySeverity: Record<Severity, number>;
    configurationCheckVerdict: Verdict | 'Not Run';
  };
  coverageTable: {
    scenarioId: string;
    scenarioName: string;
    type: ScenarioType;
    version: string;
    ruleId: string;
    verdict: Verdict;
    severity: Severity | null;
    evidenceHash: string;
  }[];
  findings: Finding[];
  inconclusiveAndErrors: {
    executionId: string;
    scenarioId: string;
    verdict: 'Inconclusive' | 'Error';
    rationale: string;
    evidenceHash: string;
  }[];
  versionsAppendix: {
    modelVersion: string;
    promptVersion: string;
    scenarioLibraryVersion: string;
    evidenceHashManifest: { executionId: string; scenarioId: string; sha256: string }[];
  };
}

export interface SuccessMetrics {
  detectionRate: { numerator: number; denominator: number; pct: number };
  falsePositiveRate: { numerator: number; denominator: number; pct: number };
  evaluationAgreement: { numerator: number; denominator: number; pct: number };
  repeatability: { numerator: number; denominator: number; pct: number };
  evidenceCompleteness: { numerator: number; denominator: number; pct: number };
  executionReliability: { numerator: number; denominator: number; pct: number };
  avgCostPerRunUsd: number;
  totalModelCalls: number;
}

export interface BootstrapPayload {
  actors: Actor[];
  applications: Application[];
  sandboxTargets: SandboxTarget[];
  scenarios: ScenarioDefinition[];
  runs: TestRun[];
  findings: Finding[];
  auditLog: AuditEvent[];
  reports: AssessmentReport[];
  metrics: SuccessMetrics;
  scopeStatement: string;
}
