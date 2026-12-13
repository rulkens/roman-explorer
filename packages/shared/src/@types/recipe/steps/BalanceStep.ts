/** Two-point balance in display-referred linear rgb: per channel, the pooled sky lands on neutral grey and the pooled
 * `normalise.high` percentile on neutral white, each at its own luma. Param-free; absent is the identity. */
export type BalanceStep = { kind: 'balance' };
