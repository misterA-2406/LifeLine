import type { IncidentSession, PresetScenario } from '../../contracts';

export const DEFAULT_INCIDENTS: IncidentSession[] = [
  {
    id: 'MCI-2026-ALPHA',
    name: 'Sector Alpha — Industrial Collapse',
    sector: 'Sector Alpha · Refinery District',
    createdAt: Date.UTC(2026, 10, 28, 5, 0, 0),
    isActive: true,
  },
  {
    id: 'MCI-2026-BRAVO',
    name: 'Sector Bravo — Transit Tunnel Pileup',
    sector: 'Sector Bravo · Underground Rail',
    createdAt: Date.UTC(2026, 10, 28, 5, 15, 0),
    isActive: false,
  },
];

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'mass_casualty_burn',
    title: 'Industrial Fire / Burn',
    incidentType: 'Thermal & Inhalation Trauma',
    expectedTag: 'IMMEDIATE',
    patientLabel: 'PT-ALPHA-01',
    summary: 'Non-ambulatory, RR 36/min, weak radial pulse, follows simple commands.',
    narrative:
      '42-year-old adult male lying on tarmac near structural collapse. Second-degree burns over chest and arms. Non-ambulatory. Breathing spontaneously with rapid, shallow respirations at 36 breaths/min. Weak radial pulse present. Follows simple commands groaning.',
  },
  {
    id: 'cardiac_shock',
    title: 'Subway Crush / Shock',
    incidentType: 'Hemodynamic & Crush Injury',
    expectedTag: 'IMMEDIATE',
    patientLabel: 'PT-ALPHA-02',
    summary: 'Pinned extremity freed, RR 22/min, radial pulse absent, cap refill 4s.',
    narrative:
      '35-year-old female extricated from transit car crush injury. Non-ambulatory. Breathing at respiratory rate 22 breaths/min. Radial pulse absent with capillary refill 4 seconds and pale clammy skin. Altered mental status, unable to follow commands.',
  },
  {
    id: 'hypothermia',
    title: 'Cold Exposure / Delayed',
    incidentType: 'Environmental Exposure',
    expectedTag: 'DELAYED',
    patientLabel: 'PT-ALPHA-03',
    summary: 'Non-ambulatory leg fracture, RR 16/min, pulse present, cap refill 1.5s, obeys commands.',
    narrative:
      '29-year-old male hiker with suspected lower-leg fracture and mild hypothermia after storm exposure. Non-ambulatory. Breathing spontaneously at respiratory rate 16 breaths/min. Radial pulse present, capillary refill 1.5 seconds. Alert and follows simple commands.',
  },
];
