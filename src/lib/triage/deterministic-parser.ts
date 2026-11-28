import type { StructuredObservations } from '../../contracts';
import { createEmptyObservations } from './start-protocol';
import { sanitizeFieldInput } from './sanitizer';

export function parseClinicalObservationsFallback(
  rawText: string,
  inputChannel: 'text' | 'voice' | 'preset' = 'text'
): StructuredObservations {
  const clean = sanitizeFieldInput(rawText);
  const lower = clean.toLowerCase();
  const obs = createEmptyObservations(clean, inputChannel, 'unavailable');

  // Patient age & sex
  const ageMatch = lower.match(/\b(\d{1,3})\s*(?:-|\s)?(?:year|yr|yo|y\/o)\b/);
  if (ageMatch) {
    const parsedAge = Number(ageMatch[1]);
    if (parsedAge > 0 && parsedAge <= 120) {
      obs.patientProfile.ageEstimate = parsedAge;
    }
  }
  if (/\b(male|man|boy|gentleman)\b/.test(lower) && !/\bfemale\b/.test(lower)) {
    obs.patientProfile.sex = 'male';
  } else if (/\b(female|woman|girl|lady)\b/.test(lower)) {
    obs.patientProfile.sex = 'female';
  }

  // Ambulatory status
  if (
    /\b(non-ambulatory|non ambulatory|not ambulatory|isn't ambulatory|cannot walk|cannot ambulate|unable to walk|unable to ambulate|ambulatory\s*[:=]\s*false|trapped|immobile|lying on|pinned|stretcher|unconscious|unresponsive)\b/.test(
      lower
    )
  ) {
    obs.ambulatory = { value: false, confidence: 'explicit' };
  } else if (
    /\b(ambulatory|walking wounded|walking around|able to walk|walked to|standing|self-evacuated)\b/.test(
      lower
    ) &&
    !/\b(not|no|unable|cannot|non)\s+ambulatory\b/.test(lower)
  ) {
    obs.ambulatory = { value: true, confidence: 'explicit' };
  }

  // Breathing & airway reposition
  if (
    /\b(still apneic|remains apneic|no breathing after|failed airway|still not breathing)\b/.test(
      lower
    )
  ) {
    obs.breathing = { value: false, confidence: 'explicit' };
    obs.breathingAfterAirwayReposition = { value: false, confidence: 'explicit' };
  } else if (
    /\b(resumed breathing|started breathing after|breathing after airway|post-maneuver breathing)\b/.test(
      lower
    )
  ) {
    obs.breathing = { value: false, confidence: 'explicit' };
    obs.breathingAfterAirwayReposition = { value: true, confidence: 'explicit' };
  } else if (
    /\b(apneic|apnea|not breathing|no spontaneous breathing|respiratory arrest)\b/.test(
      lower
    )
  ) {
    obs.breathing = { value: false, confidence: 'explicit' };
  } else if (
    /\b(breathing|respirations?|breaths?\/min|rr\s*[:=]?\s*\d+|tachypnea|bradypnea)\b/.test(
      lower
    )
  ) {
    obs.breathing = { value: true, confidence: 'explicit' };
  }

  // Respiratory rate extraction
  const rrMatch =
    lower.match(/(?:\brr\b|\brespiratory rate\b|\brespirations?\b)\s*(?:of|is|at|:|=)?\s*(\d{1,3})\b/) ||
    lower.match(/\b(\d{1,3})\s*(?:breaths?\s*\/\s*min|breaths?\s+per\s+min|bpm\s+resp)\b/);
  if (rrMatch) {
    const rrVal = Number(rrMatch[1]);
    if (rrVal >= 0 && rrVal <= 100) {
      obs.respiratoryRatePerMin = {
        value: rrVal,
        confidence: 'explicit',
        evidenceSnippet: rrMatch[0],
      };
      if (rrVal > 0 && obs.breathing.value === null) {
        obs.breathing = { value: true, confidence: 'inferred' };
      }
    }
  } else if (/\brr\s*>\s*30\b/.test(lower)) {
    obs.respiratoryRatePerMin = {
      value: 34,
      confidence: 'inferred',
      evidenceSnippet: 'RR > 30 shortcut',
    };
    if (obs.breathing.value === null) {
      obs.breathing = { value: true, confidence: 'inferred' };
    }
  }

  // Radial pulse
  if (
    /\b(no radial pulse|radial pulse absent|absent radial pulse|pulseless|weak\/no pulse|no pulse)\b/.test(
      lower
    )
  ) {
    obs.radialPulsePresent = { value: false, confidence: 'explicit' };
  } else if (
    /\b(weak radial pulse|radial pulse present|palpable radial pulse|pulse present|vitals stable|normal pulse|pulse\s+(?:strong|regular|intact|palpable))\b/.test(
      lower
    )
  ) {
    obs.radialPulsePresent = { value: true, confidence: 'explicit' };
  }

  // Capillary refill
  const crtMatch = lower.match(
    /(?:capillary refill|cap refill|crt)\s*(?:of|is|at|:|=)?\s*(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)?/
  );
  if (crtMatch) {
    const crtVal = Number(crtMatch[1]);
    if (crtVal >= 0 && crtVal <= 20) {
      obs.capillaryRefillSec = {
        value: crtVal,
        confidence: 'explicit',
        evidenceSnippet: crtMatch[0],
      };
    }
  } else if (/\bdelayed capillary refill\b|\bcap refill\s*>\s*2\b/.test(lower)) {
    obs.capillaryRefillSec = { value: 3.5, confidence: 'inferred' };
  } else if (/\bvitals stable\b/.test(lower)) {
    obs.capillaryRefillSec = { value: 1.5, confidence: 'inferred' };
  }

  // Mental status / follows commands
  if (
    /\b(cannot follow(?: simple)? commands|unable to follow(?: simple)? commands|not following(?: simple)? commands|does not follow(?: simple)? commands|fails commands|unresponsive|altered mental|confused|lethargic|unconscious|gcs\s*[3-8]\b)\b/.test(
      lower
    )
  ) {
    obs.followsSimpleCommands = { value: false, confidence: 'explicit' };
  } else if (
    /\b(follows (?:simple )?commands|obeys commands|alert and oriented|a&ox[1-4]|mental status intact|coherent|answers questions|vitals stable)\b/.test(
      lower
    )
  ) {
    obs.followsSimpleCommands = { value: true, confidence: 'explicit' };
  }

  // Major bleeding
  if (
    /\b(severe bleeding|massive hemorrhage|arterial bleed|tourniquet|exsanguinating|spurting blood)\b/.test(
      lower
    )
  ) {
    obs.majorBleedingSuspected = { value: true, confidence: 'explicit' };
  } else if (/\b(no major bleeding|minor abrasions|no active hemorrhage)\b/.test(lower)) {
    obs.majorBleedingSuspected = { value: false, confidence: 'explicit' };
  }

  // Symptoms & mechanism
  const symptomTerms = [
    'burns',
    'smoke inhalation',
    'crush injury',
    'compound fracture',
    'fracture',
    'hypothermia',
    'shivering',
    'chest pain',
    'hypotension',
    'laceration',
    'abrasions',
    'hemorrhage',
    'cyanosis',
    'tachypnea',
    'apnea',
  ];
  obs.reportedSymptoms = symptomTerms.filter((term) => lower.includes(term));

  if (lower.includes('burn') || lower.includes('fire')) {
    obs.mechanismOfInjury = 'Thermal burn / smoke exposure';
  } else if (lower.includes('crush') || lower.includes('collapse') || lower.includes('subway')) {
    obs.mechanismOfInjury = 'Blunt crush / structural entrapment';
  } else if (lower.includes('hypothermia') || lower.includes('cold') || lower.includes('blizzard')) {
    obs.mechanismOfInjury = 'Severe cold environmental exposure';
  } else if (lower.includes('collision') || lower.includes('mva')) {
    obs.mechanismOfInjury = 'High-energy blunt trauma';
  }

  if (obs.reportedSymptoms.length > 0) {
    obs.patientProfile.chiefComplaint = obs.reportedSymptoms.slice(0, 3).join(', ');
  }

  return obs;
}
