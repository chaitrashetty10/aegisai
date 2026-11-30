
import 'dotenv/config';

import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

import {
  AegisEngine,
  HttpError,
  SCOPE_STATEMENT,
} from './server/engine.ts';

const app = express();

app.use(express.json());

// Initialize the security engine
const engine = new AegisEngine();

// Identify the current actor
function actorIdFromReq(req: express.Request): string {
  return (req.header('x-actor-id') || 'actor-admin').trim();
}

// Standard API error handling
function handleError(res: express.Response, err: unknown) {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({
      error: err.message,
    });
  }

  const message =
    err instanceof Error
      ? err.message
      : 'Internal server error';

  console.error('API error:', err);

  return res.status(500).json({
    error: message,
  });
}

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get('/healthz', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    application: 'AegisAI',
  });
});

// --------------------------------------------------
// BOOTSTRAP API
// --------------------------------------------------

app.get('/api/bootstrap', (req, res) => {
  try {
    const actor = engine.getActor(actorIdFromReq(req));

    const canReadAudit = [
      'Admin',
      'Reviewer',
      'Viewer',
    ].includes(actor.role);

    res.json({
      actors: engine.actors,
      applications: engine.applications,
      sandboxTargets: engine.sandboxTargets,
      scenarios: engine.scenarios,
      runs: engine.runs,
      findings: engine.findings,
      auditLog: canReadAudit ? engine.auditLog : [],
      reports: engine.reports,
      metrics: engine.computeMetrics(),
      scopeStatement: SCOPE_STATEMENT,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// AUDIT API
// --------------------------------------------------

app.get('/api/audit', (req, res) => {
  try {
    const actor = engine.getActor(actorIdFromReq(req));

    engine.assertRole(
      actor,
      ['Admin', 'Reviewer', 'Viewer'],
      'read the append-only audit log',
    );

    res.json({
      auditLog: engine.auditLog,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// APPLICATION REGISTRATION
// --------------------------------------------------

app.post('/api/apps', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);

    const {
      name,
      type,
      sandboxTargetId,
      owner,
      description,
      customEndpoint,
    } = req.body ?? {};

    const application = engine.registerApplication({
      actorId,
      name: String(name ?? ''),
      type,
      sandboxTargetId: String(sandboxTargetId ?? ''),
      owner: String(owner ?? ''),
      description: String(description ?? ''),
      customEndpoint: customEndpoint
        ? String(customEndpoint)
        : undefined,
    });

    res.status(201).json({
      application,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// SANDBOX CONFIGURATION
// --------------------------------------------------

app.patch('/api/sandboxes/:id/posture', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);

    const {
      posture,
      activeControls,
    } = req.body ?? {};

    const target = engine.updateSandboxPosture({
      actorId,
      targetId: req.params.id,
      posture,
      activeControls,
    });

    res.json({
      target,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// SECURITY TEST EXECUTION
// --------------------------------------------------

app.post('/api/runs', (req, res) => {
  try {
    const actor = engine.getActor(actorIdFromReq(req));

    const {
      applicationId,
      scenarioIds,
      idempotencyKey,
      simulateErrorOnScenarioId,
    } = req.body ?? {};

    const run = engine.executeRunInternal({
      actor,
      applicationId: String(applicationId ?? ''),
      scenarioIds: Array.isArray(scenarioIds)
        ? scenarioIds.map(String)
        : [],
      idempotencyKey: idempotencyKey
        ? String(idempotencyKey)
        : undefined,
      simulateErrorOnScenarioId: simulateErrorOnScenarioId
        ? String(simulateErrorOnScenarioId)
        : undefined,
    });

    res.status(201).json({
      run,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// RETRY FAILED EXECUTIONS
// --------------------------------------------------

app.post(
  '/api/runs/:runId/executions/:executionId/retry',
  (req, res) => {
    try {
      const actorId = actorIdFromReq(req);

      const execution = engine.retryErrorExecution(
        actorId,
        req.params.runId,
        req.params.executionId,
      );

      res.status(201).json({
        execution,
      });
    } catch (err) {
      handleError(res, err);
    }
  },
);

// --------------------------------------------------
// PROMOTE INCONCLUSIVE FINDINGS
// --------------------------------------------------

app.post('/api/inconclusive/:executionId/promote', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);
    const { reason } = req.body ?? {};

    const finding = engine.promoteInconclusive({
      actorId,
      executionId: req.params.executionId,
      reason: String(reason ?? ''),
    });

    res.status(201).json({
      finding,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// FINDING LIFECYCLE MANAGEMENT
// --------------------------------------------------

app.post('/api/findings/:id/transition', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);
    const body = req.body ?? {};

    const finding = engine.transitionFinding({
      actorId,
      findingId: req.params.id,
      targetStatus: body.targetStatus,
      note: body.note,
      owner: body.owner,
      rejectionReason: body.rejectionReason,
      disposition: body.disposition,
      retestRunId: body.retestRunId,
      acceptedRiskJustification:
        body.acceptedRiskJustification,
      acceptedRiskExpiry: body.acceptedRiskExpiry,
    });

    res.json({
      finding,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// FINDING OWNER ASSIGNMENT
// --------------------------------------------------

app.post('/api/findings/:id/assign', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);
    const { owner } = req.body ?? {};

    const finding = engine.assignOwner(
      actorId,
      req.params.id,
      String(owner ?? ''),
    );

    res.json({
      finding,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// GEMINI AI EXPLANATION
// --------------------------------------------------

app.post('/api/findings/:id/explain', async (req, res) => {
  try {
    const actorId = actorIdFromReq(req);

    const finding = await engine.explainFindingWithGemini(
      actorId,
      req.params.id,
    );

    res.json({
      finding,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// SECURITY ASSESSMENT REPORTS
// --------------------------------------------------

app.post('/api/reports/generate', (req, res) => {
  try {
    const actorId = actorIdFromReq(req);

    const {
      applicationId,
      runId,
    } = req.body ?? {};

    const report = engine.generateReport({
      actorId,
      applicationId: String(applicationId ?? ''),
      runId: runId
        ? String(runId)
        : undefined,
    });

    res.status(201).json({
      report,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --------------------------------------------------
// AUDIT LOG PROTECTION
// --------------------------------------------------

// Audit log is append-only.
// Update and delete operations are prohibited.

app.all('/api/audit/*', (_req, res) => {
  res.status(405).json({
    error:
      'Audit log is append-only; update and delete operations are prohibited.',
  });
});

// --------------------------------------------------
// FRONTEND CONFIGURATION
// --------------------------------------------------

const isProduction =
  process.env.NODE_ENV === 'production';

const isVercel =
  process.env.VERCEL === '1';

if (!isProduction) {
  // Serve standalone static artifacts in dev even when Vite publicDir is false for Vercel builds
  const publicDir = path.resolve(process.cwd(), 'public');
  app.get('/aegisai_demo.mp4', (_req, res) => {
    res.sendFile(path.join(publicDir, 'aegisai_demo.mp4'));
  });
  app.get('/aegisai_simple_demo.mp4', (_req, res) => {
    res.sendFile(path.join(publicDir, 'aegisai_simple_demo.mp4'));
  });
  app.get('/demo-video.html', (_req, res) => {
    res.sendFile(path.join(publicDir, 'demo-video.html'));
  });
  app.get('/ux-previews.html', (_req, res) => {
    res.sendFile(path.join(publicDir, 'ux-previews.html'));
  });
  app.use('/assets/aistudio', express.static(path.join(publicDir, 'assets/aistudio')));

  // Local development using Vite middleware
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
    },
    appType: 'spa',
  });

  app.use(vite.middlewares);

} else if (!isVercel) {
  // Local production preview.
  // Vercel serves public assets through its CDN instead.

  const publicDir = path.resolve(
    process.cwd(),
    'public',
  );

  app.use(express.static(publicDir));

  app.get('*', (_req, res) => {
    res.sendFile(
      path.join(publicDir, 'index.html'),
    );
  });
}

// --------------------------------------------------
// LOCAL SERVER
// --------------------------------------------------

// Vercel imports the Express app directly.
// Do not start a separate listener on Vercel.

if (!isVercel) {
  const port = Number(process.env.PORT) || 3000;

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `AegisAI server running on http://localhost:${port}`,
    );
  });
}

// --------------------------------------------------
// VERCEL EXPORT
// --------------------------------------------------

export default app;
