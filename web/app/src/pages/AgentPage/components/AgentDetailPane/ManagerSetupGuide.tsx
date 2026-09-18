import type { SandboxStatus } from "@/api/sandbox";
import { modelProviderSelectOptionsFromCatalog } from "@/models/modelProviders";
import type { ModelProviderCatalog } from "@/models/modelProviders";
import type { TranslateFn } from "@/models/conversations";
import "./ManagerSetupGuide.css";

export type ManagerSetupGuideProps = {
  /** Whether the Manager still needs configuring. */
  incomplete: boolean;
  modelID: string;
  modelProviderID: string;
  modelProviders?: ModelProviderCatalog | null;
  /** Resolved by the workspace controller: this stays a pure component. */
  runtimeStatus?: SandboxStatus | null;
  t: TranslateFn;
};

/**
 * What stands between the user and their first conversation.
 *
 * The Manager is the entry point to every conversation and collaboration task,
 * so the app blocks other pages until it is configured. This replaces the bare
 * "configure the Manager first" notice with the three things that sentence
 * leaves out: why, how many steps there are, and which step this is.
 */
export function ManagerSetupGuide({
  incomplete,
  modelID,
  modelProviderID,
  modelProviders = null,
  runtimeStatus = null,
  t,
}: ManagerSetupGuideProps) {
  if (!incomplete) {
    return null;
  }

  const hasProvider = modelProviderSelectOptionsFromCatalog(modelProviders, []).length > 0;
  const hasModel = Boolean(modelProviderID.trim() && modelID.trim());
  const steps = [
    { done: hasProvider, label: t("setupStepModelProvider") },
    { done: hasModel, label: t("setupStepModel") },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  const currentStep = Math.min(doneCount + 1, steps.length);
  const remaining = steps.length - doneCount;

  return (
    <section className="manager-setup-guide" aria-labelledby="manager-setup-guide-title">
      <header>
        <h2 id="manager-setup-guide-title">{t("setupGuideTitle", { count: remaining })}</h2>
        <p>{t("setupGuideWhy")}</p>
      </header>
      <ol className="manager-setup-steps">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className="manager-setup-step"
            data-done={step.done ? "true" : undefined}
            data-current={!step.done && index + 1 === currentStep ? "true" : undefined}
          >
            <span className="manager-setup-step-mark" aria-hidden="true">
              {step.done ? "✓" : index + 1}
            </span>
            <span className="manager-setup-step-label">{step.label}</span>
            <span className="manager-setup-step-state">
              {step.done ? t("setupStepDone") : t("setupStepTodo")}
            </span>
          </li>
        ))}
      </ol>
      <p className="manager-setup-progress">{t("setupGuideProgress", { done: doneCount, total: steps.length })}</p>
      {/* Surfaced here rather than at the first sandboxed agent, so nobody has
          to discover a missing container runtime by hitting it. */}
      {runtimeStatus ? (
        <p className="manager-setup-runtime" data-ok={runtimeStatus.available ? "true" : undefined}>
          {runtimeStatus.available
            ? t("setupRuntimeReady", { provider: runtimeStatus.provider })
            : t("setupRuntimeUnavailable", { provider: runtimeStatus.provider })}
        </p>
      ) : null}
    </section>
  );
}
