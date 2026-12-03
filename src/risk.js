// The risk gate. Scoring ranks pools; the gate vetoes them. Any hard flag
// marks the pool FLAGGED with a stated reason, regardless of score — a
// fast-rising pool the issuer can still mint into existence is not an
// opportunity, it is a trap with good momentum.
//
// Data honesty rule: an authority field the API did not provide is
// "unknown", never "safe". Unknowns are recorded separately and surfaced
// on the dashboard/brief, but do not by themselves flag a pool.

export function evaluateRisk(pool, tokenInfo, holderShare, thresholds) {
  const flags = [];
  const unknowns = [];

  if (tokenInfo) {
    if (tokenInfo.mint_authority) {
      flags.push({
        key: 'MINT_AUTHORITY_ACTIVE',
        severity: 'hard',
        detail: `mint authority is still held (${tokenInfo.mint_authority}); the issuer can mint new supply at will`,
      });
    }
    if (tokenInfo.freeze_authority) {
      flags.push({
        key: 'FREEZE_AUTHORITY_ACTIVE',
        severity: 'hard',
        detail: `freeze authority is still held (${tokenInfo.freeze_authority}); holder accounts can be frozen`,
      });
    }
  } else {
    unknowns.push('token info unavailable — mint/freeze authority unverified');
  }

  if (pool.reserve_usd === null || pool.reserve_usd < thresholds.minReserveUsd) {
    flags.push({
      key: 'THIN_LIQUIDITY',
      severity: 'hard',
      detail: `reserve $${pool.reserve_usd ?? 'unknown'} is below the $${thresholds.minReserveUsd} floor; any sizeable exit moves or breaks the market`,
    });
  }

  if (holderShare !== null && holderShare !== undefined) {
    if (holderShare > thresholds.maxTop10HolderShare) {
      flags.push({
        key: 'HOLDER_CONCENTRATION',
        severity: 'hard',
        detail: `top-10 holders control ${(holderShare * 100).toFixed(1)}% of supply (limit ${(thresholds.maxTop10HolderShare * 100).toFixed(0)}%); a single wallet cluster can end the market`,
      });
    }
  } else {
    unknowns.push('holder distribution unavailable — concentration unverified');
  }

  return { passed: flags.length === 0, flags, unknowns, holder_share_top10: holderShare ?? null };
}
