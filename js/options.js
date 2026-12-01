/* Options: simplified Black-Scholes pricing, chain, payoff math */
(function () {
  'use strict';
  var G = window.Game;
  var O = G.Options = {};
  var R = 0.03;

  function cdf(x) { // Abramowitz-Stegun normal CDF
    var t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  }
  O.intrinsic = function (type, S, K) { return type === 'C' ? Math.max(0, S - K) : Math.max(0, K - S); };
  /** T in years, sigma annual */
  O.price = function (type, S, K, T, sigma) {
    if (T <= 0.00001) return O.intrinsic(type, S, K);
    var sq = sigma * Math.sqrt(T), d1 = (Math.log(S / K) + (R + sigma * sigma / 2) * T) / sq, d2 = d1 - sq;
    var v = type === 'C' ? S * cdf(d1) - K * Math.exp(-R * T) * cdf(d2) : K * Math.exp(-R * T) * cdf(-d2) - S * cdf(-d1);
    return Math.max(v, O.intrinsic(type, S, K) * 0.999);
  };
  O.delta = function (type, S, K, T, sigma) {
    if (T <= 0.00001) return type === 'C' ? (S > K ? 1 : 0) : (S < K ? -1 : 0);
    var sq = sigma * Math.sqrt(T), d1 = (Math.log(S / K) + (R + sigma * sigma / 2) * T) / sq;
    return type === 'C' ? cdf(d1) : cdf(d1) - 1;
  };
  O.step = function (S) { return S < 25 ? 1 : S < 60 ? 2.5 : S < 150 ? 5 : 10; };
  O.strikes = function (S) {
    var st = O.step(S), atm = Math.round(S / st) * st, a = [], i;
    for (i = -2; i <= 2; i++) a.push(Math.round((atm + i * st) * 100) / 100);
    return a;
  };
  /** the two expiry days offered: next Friday (>=2 trading days left incl. today) and the next month-end */
  O.expiries = function (day) {
    var wk = day; while (wk % 5 !== 4 || wk - day < 1) wk++;
    var mo = day; while (mo % 20 !== 19 || mo <= wk) mo++;
    return [wk, mo];
  };
  O.label = function (exp, day) {
    var left = exp - day + 1;
    return (exp % 20 === 19 ? 'Monthly' : 'Weekly') + ' · ' + left + ' trading day' + (left === 1 ? '' : 's');
  };
  /** years to expiry from current day index and minute */
  O.T = function (expDay, day, m) { return Math.max(0, ((expDay - day) + (1 - m / 390))) / 252; };
  O.sigma = function (sym, mult) { return G.TICKERS[sym].vol * Math.sqrt(252) * (mult || 1); };
  /** priced contract with a simple bid/ask */
  O.quote = function (type, S, K, expDay, day, m, sym, ivMult) {
    var T = O.T(expDay, day, m), sg = O.sigma(sym, ivMult);
    var mid = O.price(type, S, K, T, sg), h = Math.max(0.02, mid * 0.03);
    var bid = Math.max(0.01, Math.round((mid - h) * 100) / 100), ask = Math.round((mid + h) * 100) / 100;
    var intr = O.intrinsic(type, S, K);
    return { mid: mid, bid: bid, ask: Math.max(ask, bid + 0.02), delta: O.delta(type, S, K, T, sg), intrinsic: intr, timeVal: Math.max(0, mid - intr), T: T };
  };
  O.chain = function (S, sym, expDay, day, m, ivMult) {
    return O.strikes(S).map(function (K) { return { K: K, C: O.quote('C', S, K, expDay, day, m, sym, ivMult), P: O.quote('P', S, K, expDay, day, m, sym, ivMult) }; });
  };
  /** P/L per share at expiration of one leg */
  O.legPL = function (leg, S) {
    if (leg.kind === 'stock') return (S - leg.entry) * leg.dir;
    var v = O.intrinsic(leg.type, S, leg.K);
    return leg.dir > 0 ? v - leg.prem : leg.prem - v;
  };
  O.strategyPL = function (legs, S) { return legs.reduce(function (a, l) { return a + O.legPL(l, S); }, 0); };
  O.moneyness = function (type, S, K) {
    var d = type === 'C' ? S - K : K - S, tol = Math.max(0.01 * S, 0.01);
    return Math.abs(d) <= tol ? 'atm' : d > 0 ? 'itm' : 'otm';
  };
})();
