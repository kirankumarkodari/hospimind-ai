import { useGetClaimsAtRisk, type ClaimRisk } from '@hospimind/contracts';
import { formatInr, formatLakhCrore, formatPercent, isFlaggedClaim, riskTone } from '@hospimind/domain';
import { DisplayNumber } from '@hospimind/ui-native';
import { Text, View } from 'react-native';
import { CardFallback } from '../../shell/CardFallback';
import { Sheet } from '../../shell/Sheet';
import { strings } from '../../strings';

const text = strings.claims;
const RISK_TEXT = { good: 'text-teal-300', caution: 'text-yellow-400', warning: 'text-orange-400' } as const;

/** The claims behind the briefing's "at rejection risk" line. To read only: fixing them is web work. */
export function ClaimsSheet() {
  const query = useGetClaimsAtRisk();
  const claims = query.data?.filter(isFlaggedClaim);
  const amount = claims?.reduce((total, claim) => total + claim.amountPaise, 0) ?? 0;
  return (
    <Sheet title={text.title} aside={claims && text.total(claims.length, formatLakhCrore(amount))}>
      {!claims ? (
        <CardFallback query={query} className="min-h-80" />
      ) : claims.length === 0 ? (
        <Text className="font-sans text-sm text-ink-secondary">{text.none}</Text>
      ) : (
        <>
          <Text className="font-sans text-xs leading-5 text-ink-secondary">{text.fixOnWeb}</Text>
          {claims.map((claim) => (
            <ClaimLine key={claim.id} claim={claim} />
          ))}
        </>
      )}
    </Sheet>
  );
}

function ClaimLine({ claim }: { claim: ClaimRisk }) {
  const { claimNo, payer, caseLabel, branchName, amountPaise, riskPct, reason } = claim;
  return (
    <View accessible className="border-b border-line-subtle py-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="flex-1 font-semibold text-sm text-ink-primary">{claimNo}</Text>
        <DisplayNumber className="text-sm text-ink-primary">{formatInr(amountPaise)}</DisplayNumber>
      </View>
      <View className="mt-0.5 flex-row items-baseline justify-between gap-3">
        <Text className="flex-1 font-sans text-xs text-ink-secondary">
          {text.details(payer, caseLabel, branchName)}
        </Text>
        <Text className={`font-semibold text-xs ${RISK_TEXT[riskTone(riskPct)]}`}>
          {text.risk(formatPercent(riskPct))}
        </Text>
      </View>
      <Text className="mt-1 font-sans text-xs text-ink-primary">{reason}</Text>
    </View>
  );
}
