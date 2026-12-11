// Pseudocode contract for the provider adapter. Adapt to the pinned OpenAI SDK at implementation time.
// No API key or source content belongs in client-side code or logs.

async function generateChangeExplanation(task: AiTask, bundle: ChangeEvidenceBundle) {
  await policyGate.assertAllowed({ organizationId: task.organizationId, taskType: task.type, sourceContext: false });
  await usageMeter.reserve(task.organizationId, task.budgetEstimate);

  const request = {
    model: task.modelId,                  // resolved by versioned ModelRouter
    store: false,                         // Parallax owns workflow state
    max_output_tokens: task.maxOutputTokens,
    input: [
      { role: "developer", content: stablePromptRegistry.get("change-explanation", task.promptVersion) },
      { role: "user", content: serializeBoundedEvidenceBundle(bundle) }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "change_explanation_v1",
        strict: true,
        schema: changeExplanationJsonSchema
      }
    }
  };

  const response = await openai.responses.create(request);
  const normalized = normalizeResponsesOutput(response); // preserve refusal/incomplete states
  if (normalized.state !== "completed") return persistNonSuccessState(task, normalized);

  const parsed = JSON.parse(normalized.outputText);
  const value = ChangeExplanationRuntimeSchema.parse(parsed);
  await evidenceValidator.assertAllReferencesExist(bundle, value.evidenceRefs);
  await evidenceValidator.assertClaimReferences(value.facts, bundle);
  await usageMeter.reconcile(task.organizationId, task.id, normalized.usage);
  return persistValidatedOutput(task, value, normalized.usage);
}

// This function does not create PRs, execute patches, run commands or set verification state.
