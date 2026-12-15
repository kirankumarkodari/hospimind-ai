/** Approval rules in force. The backend will own these; Phase 0 mocks use the same functions. */
const LAKH_PAISE = 100_000 * 100;

export const APPROVAL_POLICY = {
  maxDiscountPct: 10,
  ownerPurchaseAbovePaise: LAKH_PAISE,
  quotesNeeded: 3,
  ownerRefundAbovePaise: 10_000 * 100,
  /** A purchase priced further above the last order than this is flagged. */
  priceRiseFlagPct: 5,
  /** Overtime over the cap for this many months in a row is flagged as a pattern. */
  overtimePatternMonths: 3,
} as const;

/** What the policy check needs to know about a request. */
export type ApprovalFacts =
  | { type: 'leave'; rosterCovered: boolean; seniorStaff: boolean }
  | { type: 'discount'; discountPct: number }
  | { type: 'purchase'; amountPaise: number; quotes: number; priceChangePct: number }
  | { type: 'refund'; amountPaise: number; verified: boolean }
  | { type: 'overtime'; hoursOverCap: number; monthsOverCap: number; groupWide: boolean };

export interface PolicyResult {
  /** Meets every rule, so it can be approved in one tap. */
  passesPolicy: boolean;
  /** Has a price, pattern or missing-quote problem. Never true when passesPolicy is true. */
  flagged: boolean;
  needsOwner: boolean;
}

export function checkPolicy(facts: ApprovalFacts): PolicyResult {
  const policy = APPROVAL_POLICY;
  switch (facts.type) {
    case 'leave':
      return { passesPolicy: facts.rosterCovered, flagged: false, needsOwner: facts.seniorStaff };
    case 'discount': {
      const withinLimit = facts.discountPct <= policy.maxDiscountPct;
      return { passesPolicy: withinLimit, flagged: false, needsOwner: !withinLimit };
    }
    case 'purchase': {
      const large = facts.amountPaise > policy.ownerPurchaseAbovePaise;
      const missingQuotes = large && facts.quotes < policy.quotesNeeded;
      const priceUp = facts.priceChangePct > policy.priceRiseFlagPct;
      const flagged = missingQuotes || priceUp;
      return { passesPolicy: !flagged, flagged, needsOwner: large };
    }
    case 'refund':
      return {
        passesPolicy: facts.verified,
        flagged: false,
        needsOwner: facts.amountPaise > policy.ownerRefundAbovePaise,
      };
    case 'overtime': {
      const overCap = facts.hoursOverCap > 0;
      return {
        passesPolicy: !overCap,
        flagged: overCap && facts.monthsOverCap >= policy.overtimePatternMonths,
        needsOwner: facts.groupWide,
      };
    }
  }
}
