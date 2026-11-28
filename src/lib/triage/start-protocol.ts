import {
  TRIAGE_URGENCY_META,
  type DeterministicTriageResult,
  type HumanReviewState,
  type ObservationField,
  type StartRuleStepId,
  type StartStepLog,
  type StructuredObservations,
  type TriageUrgency,
} from '../../contracts';

function unknownField<T>(): ObservationField<T> {
  return { value: null, confidence: 'unknown' };
}

export function createEmptyObservations(
  rawInputText: string,
  inputChannel: 'text' | 'voice' | 'preset' = 'text',
  extractedByMode: 'cloud' | 'on_device' | 'unavailable' = 'unavailable'
): StructuredObservations {
  return {
    schemaVersion: '1.0',
    rawInputText,
    inputChannel,
    patientProfile: {
      ageEstimate: null,
      sex: 'unknown',
      chiefComplaint: undefined,
    },
    ambulatory: unknownField<boolean>(),
    breathing: unknownField<boolean>(),
    breathingAfterAirwayReposition: unknownField<boolean>(),
    respiratoryRatePerMin: unknownField<number>(),
    radialPulsePresent: unknownField<boolean>(),
    capillaryRefillSec: unknownField<number>(),
    followsSimpleCommands: unknownField<boolean>(),
    majorBleedingSuspected: unknownField<boolean>(),
    reportedSymptoms: [],
    mechanismOfInjury: null,
    extractionWarnings: [],
    extractedByMode,
    extractedAt: Date.now(),
  };
}

const STANDARD_SAFETY_NOTICES = [
  'START_ADULT_V1 is a deterministic clinical decision-support aid. Responder judgment supersedes automated tagging.',
  'Control any life-threatening external hemorrhage immediately alongside airway positioning.',
];

export function evaluateStartAdult(
  observations: StructuredObservations
): DeterministicTriageResult {
  const steps: StartStepLog[] = [];
  const missing: string[] = [];
  const ambiguous: string[] = [];
  const now = Date.now();

  const finish = (
    urgency: TriageUrgency,
    rationaleCode: StartRuleStepId,
    rationaleSummary: string,
    extraRequiresReview = false
  ): DeterministicTriageResult => {
    const meta = TRIAGE_URGENCY_META[urgency];
    return {
      protocolVersion: 'START_ADULT_V1',
      urgency,
      colorTag: meta.colorTag,
      triggeredRulePath: steps,
      rationaleCode,
      rationaleSummary,
      missingObservations: missing,
      ambiguousObservations: ambiguous,
      requiresHumanReview:
        extraRequiresReview || missing.length > 0 || ambiguous.length > 0,
      safetyNotices: STANDARD_SAFETY_NOTICES,
      computedAt: now,
    };
  };

  // STEP 1: Ambulatory (Walking Wounded)
  if (observations.ambulatory.value === true) {
    steps.push({
      stepId: 'START_1_AMBULATORY',
      question: 'Is the patient able to walk (ambulatory)?',
      observedAnswer: 'Yes — patient is ambulatory',
      passed: false,
      outcome: 'MINOR',
    });
    return finish(
      'MINOR',
      'START_1_AMBULATORY',
      'Patient is ambulatory (walking wounded). Assigned Minor (Green) per START Step 1.'
    );
  }

  if (observations.ambulatory.value === null) {
    missing.push('ambulatory');
    steps.push({
      stepId: 'START_1_AMBULATORY',
      question: 'Is the patient able to walk (ambulatory)?',
      observedAnswer: 'Unknown — assuming non-ambulatory for safety',
      passed: true,
    });
  } else {
    steps.push({
      stepId: 'START_1_AMBULATORY',
      question: 'Is the patient able to walk (ambulatory)?',
      observedAnswer: 'No — patient is non-ambulatory',
      passed: true,
    });
  }

  // STEP 2: Spontaneous Breathing & Airway Repositioning
  if (observations.breathing.value === false) {
    steps.push({
      stepId: 'START_2_BREATHING_CHECK',
      question: 'Is the patient breathing spontaneously?',
      observedAnswer: 'No — apneic on initial check',
      passed: false,
    });

    if (observations.breathingAfterAirwayReposition.value === true) {
      steps.push({
        stepId: 'START_2B_AIRWAY_REPOSITION',
        question: 'Did spontaneous breathing resume after airway repositioning?',
        observedAnswer: 'Yes — breathing resumed post-maneuver',
        passed: false,
        outcome: 'IMMEDIATE',
      });
      return finish(
        'IMMEDIATE',
        'START_2B_AIRWAY_REPOSITION',
        'Apneic initially, but spontaneous breathing resumed after airway maneuver. Assigned Immediate (Red) per START Step 2B.'
      );
    }

    if (observations.breathingAfterAirwayReposition.value === false) {
      steps.push({
        stepId: 'START_2B_AIRWAY_REPOSITION',
        question: 'Did spontaneous breathing resume after airway repositioning?',
        observedAnswer: 'No — remains apneic after airway maneuver',
        passed: false,
        outcome: 'EXPECTANT',
      });
      return finish(
        'EXPECTANT',
        'START_2B_AIRWAY_REPOSITION',
        'Remains apneic despite airway repositioning maneuver. Assigned Expectant (Black) per START Step 2B.'
      );
    }

    // Airway maneuver result unknown -> conservative Immediate + human review
    missing.push('breathingAfterAirwayReposition');
    steps.push({
      stepId: 'START_2B_AIRWAY_REPOSITION',
      question: 'Did spontaneous breathing resume after airway repositioning?',
      observedAnswer: 'Pending / not yet documented — conservative Immediate escalation',
      passed: false,
      outcome: 'IMMEDIATE',
    });
    return finish(
      'IMMEDIATE',
      'START_2_BREATHING_CHECK',
      'Patient noted as not breathing, but post-airway maneuver status is unverified. Conservatively tagged Immediate (Red) pending immediate airway check.',
      true
    );
  }

  if (observations.breathing.value === null && observations.respiratoryRatePerMin.value === null) {
    missing.push('breathing');
    steps.push({
      stepId: 'START_2_BREATHING_CHECK',
      question: 'Is the patient breathing spontaneously?',
      observedAnswer: 'Not documented',
      passed: true,
    });
  } else {
    steps.push({
      stepId: 'START_2_BREATHING_CHECK',
      question: 'Is the patient breathing spontaneously?',
      observedAnswer: 'Yes — spontaneous respirations present',
      passed: true,
    });
  }

  // STEP 3: Respiratory Rate (> 30/min or < 10/min => IMMEDIATE)
  const rr = observations.respiratoryRatePerMin.value;
  if (rr !== null) {
    if (rr > 30) {
      steps.push({
        stepId: 'START_3_RESPIRATORY_RATE',
        question: 'Is respiratory rate between 10 and 30 breaths/min?',
        observedAnswer: `Tachypnea: ${rr} breaths/min (> 30 threshold)`,
        passed: false,
        outcome: 'IMMEDIATE',
      });
      return finish(
        'IMMEDIATE',
        'START_3_RESPIRATORY_RATE',
        `Respiratory rate is ${rr} breaths/min (exceeds 30/min threshold). Assigned Immediate (Red) per START Step 3.`
      );
    }
    if (rr < 10) {
      steps.push({
        stepId: 'START_3_RESPIRATORY_RATE',
        question: 'Is respiratory rate between 10 and 30 breaths/min?',
        observedAnswer: `Severe bradypnea: ${rr} breaths/min (< 10 threshold)`,
        passed: false,
        outcome: 'IMMEDIATE',
      });
      return finish(
        'IMMEDIATE',
        'START_3_RESPIRATORY_RATE',
        `Respiratory rate is ${rr} breaths/min (below 10/min threshold). Assigned Immediate (Red) per START Step 3.`
      );
    }
    steps.push({
      stepId: 'START_3_RESPIRATORY_RATE',
      question: 'Is respiratory rate between 10 and 30 breaths/min?',
      observedAnswer: `Normal range: ${rr} breaths/min`,
      passed: true,
    });
  } else {
    missing.push('respiratoryRatePerMin');
    steps.push({
      stepId: 'START_3_RESPIRATORY_RATE',
      question: 'Is respiratory rate between 10 and 30 breaths/min?',
      observedAnswer: 'Not measured',
      passed: true,
    });
  }

  // STEP 4: Perfusion (Radial Pulse Present or Capillary Refill <= 2s)
  const pulse = observations.radialPulsePresent.value;
  const crt = observations.capillaryRefillSec.value;

  if (pulse === false) {
    steps.push({
      stepId: 'START_4_PERFUSION',
      question: 'Is radial pulse present (or capillary refill <= 2 seconds)?',
      observedAnswer: 'Radial pulse absent — shock indicator',
      passed: false,
      outcome: 'IMMEDIATE',
    });
    return finish(
      'IMMEDIATE',
      'START_4_PERFUSION',
      'Radial pulse is absent, indicating perfusion compromise. Assigned Immediate (Red) per START Step 4.'
    );
  }

  if (crt !== null && crt > 2) {
    steps.push({
      stepId: 'START_4_PERFUSION',
      question: 'Is radial pulse present (or capillary refill <= 2 seconds)?',
      observedAnswer: `Delayed capillary refill: ${crt}s (> 2s threshold)`,
      passed: false,
      outcome: 'IMMEDIATE',
    });
    return finish(
      'IMMEDIATE',
      'START_4_PERFUSION',
      `Capillary refill is delayed at ${crt}s (> 2s threshold). Assigned Immediate (Red) per START Step 4.`
    );
  }

  if (pulse === true || (crt !== null && crt <= 2)) {
    const perfDesc =
      pulse === true && crt !== null
        ? `Radial pulse present; capillary refill ${crt}s`
        : pulse === true
        ? 'Radial pulse present'
        : `Capillary refill ${crt}s (<= 2s)`;
    steps.push({
      stepId: 'START_4_PERFUSION',
      question: 'Is radial pulse present (or capillary refill <= 2 seconds)?',
      observedAnswer: perfDesc,
      passed: true,
    });
  } else {
    missing.push('perfusion');
    steps.push({
      stepId: 'START_4_PERFUSION',
      question: 'Is radial pulse present (or capillary refill <= 2 seconds)?',
      observedAnswer: 'Not documented',
      passed: true,
    });
  }

  // STEP 5: Mental Status (Follows Simple Commands)
  const commands = observations.followsSimpleCommands.value;
  if (commands === false) {
    steps.push({
      stepId: 'START_5_MENTAL_STATUS',
      question: 'Does the patient follow simple commands?',
      observedAnswer: 'No — altered mental status / unresponsive to commands',
      passed: false,
      outcome: 'IMMEDIATE',
    });
    return finish(
      'IMMEDIATE',
      'START_5_MENTAL_STATUS',
      'Patient cannot follow simple commands (neurologic compromise). Assigned Immediate (Red) per START Step 5.'
    );
  }

  if (commands === true) {
    steps.push({
      stepId: 'START_5_MENTAL_STATUS',
      question: 'Does the patient follow simple commands?',
      observedAnswer: 'Yes — obeys simple commands',
      passed: true,
      outcome: missing.length > 0 ? 'IMMEDIATE' : 'DELAYED',
    });
  } else {
    missing.push('followsSimpleCommands');
    steps.push({
      stepId: 'START_5_MENTAL_STATUS',
      question: 'Does the patient follow simple commands?',
      observedAnswer: 'Not documented',
      passed: false,
    });
  }

  // Conservative escalation if critical RPM steps were missing
  const hasCriticalGap =
    missing.includes('breathing') ||
    missing.includes('respiratoryRatePerMin') ||
    missing.includes('perfusion') ||
    missing.includes('followsSimpleCommands');

  if (hasCriticalGap) {
    const gapList = missing.join(', ');
    steps.push({
      stepId: 'START_INCOMPLETE_CONSERVATIVE',
      question: 'Are all critical START RPM parameters documented?',
      observedAnswer: `Missing: ${gapList} — conservative Immediate escalation`,
      passed: false,
      outcome: 'IMMEDIATE',
    });
    return finish(
      'IMMEDIATE',
      'START_INCOMPLETE_CONSERVATIVE',
      `Incomplete physiological data (${gapList}). Conservatively tagged Immediate (Red) until responder verifies full RPM vitals.`,
      true
    );
  }

  return finish(
    'DELAYED',
    'START_5_MENTAL_STATUS',
    'Non-ambulatory, respirations 10–30/min, adequate perfusion, and obeys simple commands. Assigned Delayed (Yellow) per START Step 5.'
  );
}

export function createInitialHumanReview(
  deterministic: DeterministicTriageResult
): HumanReviewState {
  return {
    status: 'unreviewed',
    effectiveUrgency: deterministic.urgency,
  };
}

export function evaluateHumanReview(
  deterministic: DeterministicTriageResult,
  action:
    | { type: 'confirm'; reviewerLabel?: string }
    | {
        type: 'override';
        urgency: TriageUrgency;
        reason: string;
        reviewerLabel?: string;
      }
): HumanReviewState {
  const reviewedAt = Date.now();
  if (action.type === 'confirm') {
    return {
      status: 'confirmed',
      effectiveUrgency: deterministic.urgency,
      reviewerLabel: action.reviewerLabel?.trim() || 'Field Supervisor',
      reviewedAt,
    };
  }
  const cleanReason = action.reason.trim();
  if (!cleanReason) {
    throw new Error('Clinical override requires an explicit justification reason.');
  }
  return {
    status: 'overridden',
    effectiveUrgency: action.urgency,
    overriddenUrgency: action.urgency,
    overrideReason: cleanReason,
    reviewerLabel: action.reviewerLabel?.trim() || 'Field Supervisor',
    reviewedAt,
  };
}
