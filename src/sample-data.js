// Cached sample API responses, in the exact JSON:API shape the CoinGecko
// Onchain API returns, used for offline development and the self-test.
// THIS IS NOT LIVE DATA. Every artifact produced in sample mode is stamped
// mode:"sample" in its provenance, and the dashboard/brief say so too.
// Captured-at is fixed so sample runs are deterministic.

export const SAMPLE_CAPTURED_AT = '2026-12-03T06:00:00.000Z';

const T = {
  solaris: 'SoLaR1sXk9mQ2vN8pZd4wHf7tYu3bCx6eAj5sKnMqVpR',
  puppy: 'PuPpY7dF3gH8jK2mN5qR9tV4wX6zA1bC3eG7hJ9kLmN4',
  rugx: 'RuGxQ2wE5rT8yU1iO4pA7sD0fG3hJ6kL9zX2cV5bN8mQ',
  thin: 'Th1NLq4wE7rT0yU3iO6pA9sD2fG5hJ8kL1zX4cV7bN0',
  whale: 'WhA1EQ3wE6rT9yU2iO5pA8sD1fG4hJ7kL0zX3cV6bN9',
  freezy: 'FrEeZy5wE8rT1yU4iO7pA0sD3fG6hJ9kL2zX5cV8bN1',
  meh: 'MeH7qW0eR3tY6uI9oP2aS5dF8gH1jK4lZ7xC0vB3nM6q',
};
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SOL = 'So11111111111111111111111111111111111111112';

function pool({ addr, base, quote = USDC, quoteSym = 'USDC', created, reserve, vol, chg, txns, fdv, price, dex = 'raydium' }) {
  return {
    id: `solana_${addr}`,
    type: 'pool',
    attributes: {
      address: addr,
      name: `${base.sym} / ${quoteSym}`,
      pool_created_at: created,
      base_token_price_usd: String(price),
      quote_token_price_usd: '1.0',
      reserve_in_usd: String(reserve),
      volume_usd: { h1: String(vol.h1), h6: String(vol.h6), h24: String(vol.h24) },
      price_change_percentage: { m5: '0.4', m15: '1.1', m30: String(chg.m30), h1: String(chg.h1), h6: String(chg.h6), h24: String(chg.h24) },
      transactions: {
        h1: { buys: txns.h1.buys, sells: txns.h1.sells, buyers: txns.h1.buys, sellers: txns.h1.sells },
        h24: { buys: txns.h24.buys, sells: txns.h24.sells, buyers: txns.h24.buys, sellers: txns.h24.sells },
      },
      market_cap_usd: String(fdv * 0.62),
      fdv_usd: String(fdv),
    },
    relationships: {
      base_token: { data: { id: `solana_${base.addr}`, type: 'token' } },
      quote_token: { data: { id: `solana_${quote}`, type: 'token' } },
      dex: { data: { id: dex, type: 'dex' } },
    },
  };
}

function includedFor(tokens) {
  const inc = tokens.map((t) => ({
    id: `solana_${t.addr}`, type: 'token',
    attributes: { address: t.addr, name: t.name, symbol: t.sym, decimals: 9, coingecko_coin_id: null },
  }));
  inc.push({ id: `solana_${USDC}`, type: 'token', attributes: { address: USDC, name: 'USD Coin', symbol: 'USDC', decimals: 6 } });
  inc.push({ id: `solana_${SOL}`, type: 'token', attributes: { address: SOL, name: 'Wrapped SOL', symbol: 'SOL', decimals: 9 } });
  return inc;
}

const TOKENS = {
  solaris: { addr: T.solaris, sym: 'SOLARIS', name: 'Solaris Dawn' },
  puppy: { addr: T.puppy, sym: 'PUPPY', name: 'Puppy Season' },
  rugx: { addr: T.rugx, sym: 'RUGX', name: 'RugX Protocol' },
  thin: { addr: T.thin, sym: 'THIN', name: 'ThinAir' },
  whale: { addr: T.whale, sym: 'WHALE', name: 'Whale Games' },
  freezy: { addr: T.freezy, sym: 'FREEZY', name: 'Freezy Finance' },
  meh: { addr: T.meh, sym: 'MEH', name: 'MehCoin' },
};

const POOLS = {
  solaris: pool({
    addr: 'PooLSoLaR1sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA1', base: TOKENS.solaris,
    created: '2026-12-02T10:00:00Z', reserve: 420_000, fdv: 2_900_000, price: 0.0029,
    vol: { h1: 61_000, h6: 310_000, h24: 905_000 }, chg: { m30: 2.1, h1: 5.4, h6: 18.2, h24: 38.5 },
    txns: { h1: { buys: 210, sells: 150 }, h24: { buys: 3100, sells: 2400 } },
  }),
  puppy: pool({
    addr: 'PooLPuPpYBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB2', base: TOKENS.puppy,
    created: '2026-12-03T03:30:00Z', reserve: 65_000, fdv: 780_000, price: 0.00078,
    vol: { h1: 48_000, h6: 150_000, h24: 212_000 }, chg: { m30: 6.8, h1: 22.4, h6: 74.0, h24: 121.0 },
    txns: { h1: { buys: 420, sells: 190 }, h24: { buys: 1900, sells: 1050 } },
  }),
  rugx: pool({
    addr: 'PooLRuGxQCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC3', base: TOKENS.rugx,
    created: '2026-12-02T22:15:00Z', reserve: 88_000, fdv: 1_150_000, price: 0.00115,
    vol: { h1: 12_000, h6: 66_000, h24: 190_000 }, chg: { m30: 1.2, h1: 3.9, h6: 12.0, h24: 24.6 },
    txns: { h1: { buys: 130, sells: 96 }, h24: { buys: 1500, sells: 1180 } },
  }),
  thin: pool({
    addr: 'PooLTh1NLDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD4', base: TOKENS.thin,
    created: '2026-12-02T18:40:00Z', reserve: 3_800, fdv: 96_000, price: 0.000096,
    vol: { h1: 900, h6: 4_100, h24: 9_700 }, chg: { m30: 3.3, h1: 9.1, h6: 21.0, h24: 44.0 },
    txns: { h1: { buys: 26, sells: 14 }, h24: { buys: 240, sells: 150 } },
  }),
  whale: pool({
    addr: 'PooLWhA1EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE5', base: TOKENS.whale,
    created: '2026-12-01T09:20:00Z', reserve: 260_000, fdv: 4_100_000, price: 0.0041,
    vol: { h1: 22_000, h6: 120_000, h24: 402_000 }, chg: { m30: 0.8, h1: 2.4, h6: 7.7, h24: 15.9 },
    txns: { h1: { buys: 96, sells: 88 }, h24: { buys: 1250, sells: 1090 } },
  }),
  freezy: pool({
    addr: 'PooLFrEeZyFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF6', base: TOKENS.freezy,
    created: '2026-12-02T06:05:00Z', reserve: 145_000, fdv: 1_700_000, price: 0.0017,
    vol: { h1: 9_500, h6: 51_000, h24: 133_000 }, chg: { m30: 0.6, h1: 1.8, h6: 5.2, h24: 9.8 },
    txns: { h1: { buys: 74, sells: 61 }, h24: { buys: 880, sells: 760 } },
  }),
  meh: pool({
    addr: 'PooLMeH7qGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG7', base: TOKENS.meh, quote: SOL, quoteSym: 'SOL',
    created: '2026-11-30T14:00:00Z', reserve: 21_000, fdv: 310_000, price: 0.00031,
    vol: { h1: 210, h6: 1_150, h24: 3_900 }, chg: { m30: 0.1, h1: 0.4, h6: 1.1, h24: 2.2 },
    txns: { h1: { buys: 7, sells: 6 }, h24: { buys: 96, sells: 88 } },
  }),
};

function tokenInfo(t, { mint = null, freeze = null, supply = '1000000000', fdv = 1_000_000 } = {}) {
  return {
    data: {
      id: `solana_${t.addr}`, type: 'token',
      attributes: {
        address: t.addr, name: t.name, symbol: t.sym, decimals: 9,
        total_supply: supply, price_usd: '0.001', fdv_usd: String(fdv),
        total_reserve_in_usd: '150000', volume_usd: { h24: '120000' },
        mint_authority: mint, freeze_authority: freeze,
      },
    },
  };
}

function holders(pcts) {
  return { data: { attributes: { holders: pcts.map((p, i) => ({ address: `holder${i + 1}`, percentage: p })) } } };
}

export const SAMPLE = {
  captured_at: SAMPLE_CAPTURED_AT,
  new_pools: {
    data: [POOLS.puppy, POOLS.rugx, POOLS.thin, POOLS.solaris],
    included: includedFor([TOKENS.puppy, TOKENS.rugx, TOKENS.thin, TOKENS.solaris]),
  },
  trending_pools: {
    data: [POOLS.solaris, POOLS.whale, POOLS.freezy, POOLS.meh, POOLS.puppy],
    included: includedFor([TOKENS.solaris, TOKENS.whale, TOKENS.freezy, TOKENS.meh, TOKENS.puppy]),
  },
  token_info: {
    [T.solaris]: tokenInfo(TOKENS.solaris, { fdv: 2_900_000 }),
    [T.puppy]: tokenInfo(TOKENS.puppy, { fdv: 780_000 }),
    [T.rugx]: tokenInfo(TOKENS.rugx, { mint: 'MintAuthRugX1111111111111111111111111111111', fdv: 1_150_000 }),
    [T.thin]: tokenInfo(TOKENS.thin, { fdv: 96_000 }),
    [T.whale]: tokenInfo(TOKENS.whale, { fdv: 4_100_000 }),
    [T.freezy]: tokenInfo(TOKENS.freezy, { freeze: 'FreezeAuthFreezy11111111111111111111111111', fdv: 1_700_000 }),
    [T.meh]: tokenInfo(TOKENS.meh, { fdv: 310_000 }),
  },
  top_holders: {
    [T.solaris]: holders([6.1, 4.2, 3.0, 2.4, 1.9, 1.5, 1.2, 0.9, 0.6, 0.4]),
    [T.puppy]: holders([9.8, 6.4, 4.1, 3.3, 2.6, 2.0, 1.6, 1.2, 0.9, 0.7]),
    [T.rugx]: holders([12.0, 7.5, 5.0, 3.8, 2.9, 2.2, 1.7, 1.3, 1.0, 0.8]),
    [T.thin]: holders([15.0, 9.0, 6.0, 4.0, 3.0, 2.0, 1.5, 1.0, 0.8, 0.6]),
    [T.whale]: holders([24.0, 16.0, 11.0, 8.0, 6.0, 4.5, 3.5, 2.5, 1.5, 1.0]),
    [T.freezy]: holders([8.0, 5.5, 4.0, 3.0, 2.4, 1.9, 1.5, 1.1, 0.8, 0.6]),
    [T.meh]: holders([7.0, 5.0, 3.6, 2.8, 2.2, 1.8, 1.4, 1.0, 0.8, 0.6]),
  },
  markets: [
    { id: 'solana', symbol: 'sol', name: 'Solana', current_price: 214.32, market_cap: 118_400_000_000, price_change_percentage_24h: 3.84, total_volume: 4_120_000_000 },
    { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', current_price: 97_240, market_cap: 1_924_000_000_000, price_change_percentage_24h: 1.92, total_volume: 38_500_000_000 },
    { id: 'ethereum', symbol: 'eth', name: 'Ethereum', current_price: 3_690, market_cap: 443_800_000_000, price_change_percentage_24h: 2.47, total_volume: 21_300_000_000 },
    { id: 'jupiter-exchange-solana', symbol: 'jup', name: 'Jupiter', current_price: 0.84, market_cap: 2_610_000_000, price_change_percentage_24h: -4.16, total_volume: 96_000_000 },
    { id: 'raydium', symbol: 'ray', name: 'Raydium', current_price: 4.92, market_cap: 1_290_000_000, price_change_percentage_24h: 5.31, total_volume: 71_000_000 },
  ],
};

/** A data source with the same shape as CoinGeckoClient's wrapped responses. */
export class SampleSource {
  constructor() { this.cfg = { network: 'solana' }; }
  wrap(endpoint, body) {
    return {
      data: body,
      source: { endpoint, mode: 'sample', tier: 'sample' },
      fetched_at: SAMPLE_CAPTURED_AT,
      fetched_at_ms: Date.parse(SAMPLE_CAPTURED_AT),
      from_cache: true,
    };
  }
  async newPools() { return this.wrap('/onchain/networks/solana/new_pools', SAMPLE.new_pools); }
  async trendingPools() { return this.wrap('/onchain/networks/solana/trending_pools', SAMPLE.trending_pools); }
  async tokenInfo(_network, address) {
    const body = SAMPLE.token_info[address];
    if (!body) throw new Error(`sample: no token info for ${address}`);
    return this.wrap(`/onchain/networks/solana/tokens/${address}/info`, body);
  }
  async topHolders(_network, address) {
    const body = SAMPLE.top_holders[address];
    if (!body) throw new Error(`sample: no holders for ${address}`);
    return this.wrap(`/onchain/networks/solana/tokens/${address}/top_holders`, body);
  }
  async markets() { return this.wrap('/coins/markets', SAMPLE.markets); }
}
