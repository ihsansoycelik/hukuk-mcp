/**
 * Ambiguity thresholds shared by hukuk_sor and maddeAra card prior.
 * esik/marj mirror retrieval's calibrated YONLENDIRME_ESIKLERI (single source).
 */
import { YONLENDIRME_ESIKLERI } from "@hukuk/retrieval";

export const YONLENDIRME = {
  /** runner-up within this score gap is named in a DİĞER OLASILIK line */
  yakinFark: 0.06,
  /**
   * Calibrated against the retrieval team's 138-row routing golden set:
   * positive top-1 scores p10=0.334 / p50=0.582; out-of-domain traps median
   * 0.121, p90 0.220. 0.30 keeps 28/28 traps ambiguous at a 9.4% false-ambiguous
   * cost on positives. Same value as YONLENDIRME_ESIKLERI.minSkor.
   */
  esik: YONLENDIRME_ESIKLERI.minSkor,
  /** minimum gap between #1 and #2 before we ask the user to choose */
  marj: YONLENDIRME_ESIKLERI.minFark,
  maxAday: 3,
} as const;
