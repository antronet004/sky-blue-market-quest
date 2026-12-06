/* Sky Blue: Market Quest - state, XP, badges, glossary, adaptive skill model */
(function () {
  'use strict';
  var G = window.Game = window.Game || {};
  var KEY = 'skyblue_market_quest_v1';

  G.LEVELS = [
    { n: 'Rookie', xp: 0 }, { n: 'Apprentice', xp: 150 }, { n: 'Trader', xp: 450 },
    { n: 'Pro', xp: 900 }, { n: 'Wall Street Wiz', xp: 1500 }
  ];

  G.TICKERS = {
    BOBA: { sym: 'BOBA', name: 'Boba Bros', icon: '🧋', base: 38.5, vol: 0.016, drift: 0.0002, spread: 0.0006, mom: 0.05, beta: 0.8, v0: 24000, blurb: 'Bubble tea chain. Steady and popular.', color: '#c98b5b' },
    PIXL: { sym: 'PIXL', name: 'PixelPets', icon: '🐾', base: 64, vol: 0.036, drift: 0.0, spread: 0.0012, mom: 0.12, beta: 1.2, v0: 30000, blurb: 'Virtual pet game. Volatile!', color: '#a77bff' },
    ZOOM: { sym: 'ZOOM', name: 'RocketRide', icon: '🛴', base: 29, vol: 0.044, drift: 0.0, spread: 0.0015, mom: 0.1, beta: 1.4, v0: 40000, blurb: 'Electric scooters. Very volatile.', color: '#ff9f43' },
    SNAK: { sym: 'SNAK', name: 'SolarSnack', icon: '☀️', base: 18.2, vol: 0.024, drift: 0.0001, spread: 0.0009, mom: 0.06, beta: 1.0, v0: 36000, blurb: 'Solar-powered vending machines.', color: '#ffc94a' },
    KICK: { sym: 'KICK', name: 'KickVault', icon: '👟', base: 112, vol: 0.032, drift: 0.0001, spread: 0.0008, mom: 0.2, beta: 1.1, v0: 18000, blurb: 'Sneaker resale. Hype-driven!', color: '#ff5a5f' },
    GRWN: { sym: 'GRWN', name: 'GreenGrocer', icon: '🥦', base: 24, vol: 0.01, drift: 0.0001, spread: 0.0004, mom: 0.02, beta: 0.5, v0: 50000, blurb: 'Groceries. Boring and calm.', color: '#2ec27e' }
  };
  G.TICKER_ORDER = ['GRWN', 'BOBA', 'SNAK', 'KICK', 'PIXL', 'ZOOM'];

  // ---------- Glossary ----------
  var W = {
    stock: ['Stock', 'A tiny slice of ownership in a company. Own a share, own a piece!'],
    share: ['Share', 'One unit of ownership in a company. If a company has 1,000 shares and you own 10, you own 1% of it.'],
    ipo: ['IPO', 'Initial Public Offering: the first time a company sells shares to the public.'],
    exchange: ['Exchange', 'A marketplace where buyers and sellers of stocks get matched, like a giant organized farmers market.'],
    ticker: ['Ticker', 'The short code for a stock, like BOBA for Boba Bros.'],
    marketcap: ['Market Cap', 'The total value of a company: share price x number of shares.'],
    price: ['Price', 'The most recent amount a buyer and seller agreed on. It is what buyers will pay, not what a company is "worth" for sure.'],
    supply: ['Supply', 'How many sellers want to sell. More sellers push the price down.'],
    demand: ['Demand', 'How many buyers want to buy. More buyers push the price up.'],
    bull: ['Bull Market', 'A time when prices are rising. Bulls thrust their horns up!'],
    bear: ['Bear Market', 'A time when prices are falling. Bears swipe their paws down.'],
    candle: ['Candlestick', 'A chart shape that shows the open, high, low and close of a time period.'],
    ohlc: ['OHLC', 'Open, High, Low, Close: the four prices that build a candle.'],
    wick: ['Wick', 'The thin line on a candle showing how high or low the price reached.'],
    volume: ['Volume', 'How many shares traded. Big volume means lots of people care.'],
    trend: ['Trend', 'The general direction of price: up, down or sideways.'],
    support: ['Support', 'A price floor where buyers often step in and stop a fall.'],
    resistance: ['Resistance', 'A price ceiling where sellers often step in and stop a rise.'],
    ma: ['Moving Average', 'The average of the last N prices, drawn as a smooth line. It filters out noise to show the trend.'],
    bid: ['Bid', 'The highest price a buyer will pay right now. You SELL at the bid.'],
    ask: ['Ask', 'The lowest price a seller will accept right now. You BUY at the ask.'],
    spread: ['Spread', 'The gap between the bid and the ask. It is a small built-in cost of trading.'],
    market_order: ['Market Order', 'Buy or sell right now at the best available price. Fast, but you take whatever price is there.'],
    limit_order: ['Limit Order', 'Buy or sell only at your price or better. You control price, but it might never fill.'],
    stoploss: ['Stop-Loss', 'An order that automatically sells if the price falls to your exit level, capping your loss.'],
    takeprofit: ['Take-Profit', 'An order that automatically sells when the price reaches your goal, locking in the win.'],
    rr: ['Risk/Reward', 'How much you could win compared to how much you could lose. 2:1 means you aim to win $2 for every $1 you risk.'],
    positionsize: ['Position Size', 'How many shares you trade. Sized so a stop-out only costs about 1% of your account.'],
    long: ['Long', 'Buying a stock hoping the price goes UP.'],
    short: ['Short', 'Selling borrowed shares hoping the price goes DOWN, then buying them back cheaper.'],
    pdt: ['Pattern Day Trader rule', 'A real-life US rule: accounts under $25,000 are limited in how often they can day trade. Another reason real trading is for adults.'],
    daytrade: ['Day Trade', 'Opening and closing a trade on the same day, so you hold nothing overnight.'],
    gap: ['Gap', 'When a price jumps from one level to another with no trading in between, often after big news.'],
    earnings: ['Earnings', 'A company\'s report card on how much money it made. Prices often gap on earnings day.'],
    volatility: ['Volatility', 'How much and how fast a price swings. High volatility = bigger chances and bigger risks.'],
    drawdown: ['Drawdown', 'How far your account has fallen from its highest point.'],
    pnl: ['P&L', 'Profit and Loss: how much you have made or lost.'],
    fomo: ['FOMO', 'Fear Of Missing Out: the urge to chase a stock because everyone else is buying.'],
    revenge: ['Revenge Trading', 'Trying to win back a loss fast with a bigger, sloppier trade. A classic account-killer.'],
    overconf: ['Overconfidence', 'Thinking you cannot lose after a few wins, so you take bigger risks.'],
    journal: ['Trading Journal', 'A diary of your trades and why you took them. The best way to improve.'],
    option: ['Option', 'A contract giving you the right (not the obligation) to buy or sell 100 shares at a locked price before a date.'],
    call: ['Call', 'The right to BUY at the strike price. Gains when the stock goes up. Think: concert presale coupon.'],
    put: ['Put', 'The right to SELL at the strike price. Gains when the stock goes down. Think: phone insurance.'],
    strike: ['Strike Price', 'The locked-in price in an option contract.'],
    premium: ['Premium', 'The price you pay for an option. It is the most you can lose when buying one.'],
    expiration: ['Expiration', 'The date an option stops existing.'],
    itm: ['In the Money', 'An option that already has real value if used now (call: stock above strike; put: stock below).'],
    atm: ['At the Money', 'Stock price is about equal to the strike.'],
    otm: ['Out of the Money', 'An option with no real value yet. Cheap, but more likely to expire worthless.'],
    intrinsic: ['Intrinsic Value', 'The real, use-it-now value of an option. Call: max(0, stock - strike). Put: max(0, strike - stock).'],
    timevalue: ['Time Value', 'The extra part of the premium paid for the chance of more movement before expiry. It melts away.'],
    theta: ['Theta', 'Time decay: how much value an option loses each day just from time passing. Like melting ice cream!'],
    delta: ['Delta', 'About how much an option price moves when the stock moves $1.'],
    leverage: ['Leverage', 'Controlling a lot with a little. Boosts gains AND losses.'],
    coveredcall: ['Covered Call', 'Own 100 shares and sell a call against them to collect rent (premium). It caps your upside.'],
    protectiveput: ['Protective Put', 'Own shares and buy a put as insurance against a big drop.'],
    ivcrush: ['IV Crush', 'After big news, uncertainty vanishes and option prices drop fast, even if you guessed the direction right.'],
    diversification: ['Diversification', 'Spreading money across different things so one bad one cannot sink you.'],
    equity: ['Equity', 'Your total account value: cash plus the value of everything you hold.']
  };
  G.GLOSSARY = {};
  Object.keys(W).forEach(function (k) { G.GLOSSARY[k] = { word: W[k][0], def: W[k][1] }; });

  G.BADGES = {
    first_trade: ['First Trade', '🌱', 'Close your first trade on the desk.'],
    stop_saver: ['Stop-Loss Saver', '🛡️', 'A stop-loss limits a loss to what you planned.'],
    rr2: ['2:1 Master', '⚖️', 'Close 3 trades planned at 2:1 reward-to-risk or better.'],
    diamond: ['Diamond Discipline', '💎', 'Earn 3 A grades in a row.'],
    theta: ['Theta Tamer', '🍦', 'Finish the melting ice cream lesson.'],
    fomo_fixer: ['Fomo Fixer', '🦊', 'Ace the Mindset Mountain scenarios.'],
    crystal: ['Crystal Clear', '🔮', 'Score 7+ in Candle Crystal Ball.'],
    lemon: ['Lemon Mogul', '🍋', 'Finish Lemonade Lane.'],
    scholar: ['Scholar', '🎓', 'Complete all 6 chapters.'],
    green_day: ['Green Day', '📈', 'End a trading day with a profit.'],
    option_rookie: ['Option Rookie', '🎫', 'Buy your first option.'],
    journaler: ['Dear Diary', '📓', 'Write 5 journal notes.'],
    boss_earnings: ['Earnings Ace', '📊', 'Beat Earnings Day.'],
    boss_crash: ['Crash Survivor', '🌪️', 'Beat the Flash Crash.'],
    boss_meme: ['Meme Master', '🚀', 'Beat Meme Mania.'],
    wiz: ['Wall Street Wiz', '👑', 'Finish the whole game.'],
    tier_up: ['Level Up!', '⬆️', 'Reach a higher skill tier.'],
    challenger: ['Challenge Accepted', '🔥', 'Complete a Challenge Up goal.']
  };

  G.OUTFITS = {
    beads_pink: { name: 'Pink Braid Beads', cost: 40, slot: 'beads', icon: '💖', color: '#FF7AA2' },
    beads_gold: { name: 'Gold Braid Beads', cost: 50, slot: 'beads', icon: '⭐', color: '#FFC94A' },
    beads_rainbow: { name: 'Rainbow Beads', cost: 90, slot: 'beads', icon: '🌈', color: 'rainbow' },
    headphones: { name: 'Studio Headphones', cost: 80, slot: 'neck', icon: '🎧' },
    goldkicks: { name: 'Gold Sneakers', cost: 60, slot: 'shoes', icon: '👟' },
    jacket: { name: 'Trader Jacket', cost: 150, slot: 'jacket', icon: '🧥' }
  };

  // ---------- Save data ----------
  function defaults() {
    return {
      v: 2, xp: 0, coins: 0, cash: 10000, startCash: 10000, day: 0, prices: {}, optPositions: [],
      badges: {}, words: {}, chapters: {}, bosses: {}, outfits: { owned: {}, equip: {} },
      journal: [], trades: [],
      days: [], scoreHist: [], passed: {}, lbSeen: 0,
      stats: { trades: 0, wins: 0, streakA: 0, bestStreakA: 0, bestStreakAt: 0, rr2: 0, stopsSaved: 0, pnl: 0, notes: 0 },
      settings: { mute: false, speed: 1, reduceMotion: false, musicOn: true, musicVol: 0.6 },
      finale: false, started: false, seen: {},
      skill: { quiz: {}, answers: [], grades: [], mini: [], hints: 0, tier: 0, history: [{ tier: 0, at: Date.now() }], struggle: 0, bad: 0, challenges: 0, ease: false }
    };
  }
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    Object.keys(src).forEach(function (k) {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && typeof src[k] === 'object' && src[k] && !Array.isArray(src[k])) merge(base[k], src[k]);
      else base[k] = src[k];
    });
    return base;
  }
  var S = G.State = {
    d: defaults(),
    load: function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (raw) S.d = merge(defaults(), JSON.parse(raw));
      } catch (e) { S.d = defaults(); }
      return S.d;
    },
    save: function () {
      try { window.localStorage.setItem(KEY, JSON.stringify(S.d)); } catch (e) { /* storage blocked */ }
    },
    resetAll: function () {
      S.d = defaults(); S.save();
    },
    resetPortfolio: function () {
      S.d.cash = S.d.startCash; S.d.optPositions = []; S.d.prices = {}; S.d.day = 0; S.save();
    },
    level: function () {
      var xp = S.d.xp, idx = 0, i;
      for (i = 0; i < G.LEVELS.length; i++) if (xp >= G.LEVELS[i].xp) idx = i;
      var cur = G.LEVELS[idx], nxt = G.LEVELS[idx + 1];
      return { idx: idx, name: cur.n, next: nxt ? nxt.n : null, pct: nxt ? (xp - cur.xp) / (nxt.xp - cur.xp) : 1, toNext: nxt ? nxt.xp - xp : 0 };
    },
    addXP: function (n, why) {
      if (!n) return;
      var before = S.level().idx;
      S.d.xp += n; S.d.coins += n;
      if (G.UI && G.UI.floatXP) G.UI.floatXP(n, why);
      var after = S.level().idx;
      if (after > before && G.UI) {
        G.UI.sfx('levelup'); G.UI.confetti();
        G.UI.toast('Level up! You are now ' + G.LEVELS[after].n + '!', 'good');
      }
      S.save();
    },
    badge: function (id) {
      if (S.d.badges[id] || !G.BADGES[id]) return false;
      S.d.badges[id] = Date.now();
      if (G.UI) { G.UI.toast(G.BADGES[id][1] + ' Badge: ' + G.BADGES[id][0] + '!', 'good'); setTimeout(function () { G.UI.sfx('badge'); }, 700); }
      S.save(); return true;
    },
    learn: function (words) {
      (words || []).forEach(function (w) {
        if (G.GLOSSARY[w] && !S.d.words[w]) {
          S.d.words[w] = 1;
          if (G.UI) G.UI.toast('New word in Sky\'s Dictionary: ' + G.GLOSSARY[w].word, 'info');
        }
      });
      S.save();
    },
    chapterDone: function (n) { return !!(S.d.chapters[n] && S.d.chapters[n].done); },
    chapterUnlocked: function (n) { return n === 1 || S.chapterDone(n - 1); },
    owns: function (id) { return !!S.d.outfits.owned[id]; },
    buy: function (id) {
      var o = G.OUTFITS[id];
      if (!o || S.owns(id) || S.d.coins < o.cost) return false;
      S.d.coins -= o.cost; S.d.outfits.owned[id] = true; S.d.outfits.equip[o.slot] = id; S.save(); return true;
    },
    equip: function (id, on) {
      var o = G.OUTFITS[id]; if (!o || !S.owns(id)) return;
      if (on) S.d.outfits.equip[o.slot] = id; else delete S.d.outfits.equip[o.slot];
      S.save();
    }
  };

  // ---------- Adaptive skill model ----------
  var TIER_NAMES = ['Beginner', 'Explorer', 'Challenger', 'Pro'];
  var TIER_ICONS = ['🌱', '🧭', '🔥', '💎'];
  var Sk = G.Skill = {
    names: TIER_NAMES, icons: TIER_ICONS,
    rec: function () { return S.d.skill; },
    quizAnswer: function (topic, correct, diff) {
      var s = S.d.skill;
      var t = s.quiz[topic] = s.quiz[topic] || { c: 0, n: 0 };
      t.n++; if (correct) t.c++;
      s.answers.push(correct ? 1 : 0); if (s.answers.length > 30) s.answers.shift();
      Sk.recompute();
    },
    miniResult: function (id, score) { // score 0..1
      var s = S.d.skill; s.mini.push({ id: id, s: score }); if (s.mini.length > 12) s.mini.shift(); Sk.recompute();
    },
    hint: function () { S.d.skill.hints++; Sk.recompute(); },
    tradeGrade: function (score) { // 0..100
      var s = S.d.skill; s.grades.push(score); if (s.grades.length > 12) s.grades.shift();
      if (score < 55) { s.bad++; } else { s.bad = 0; }
      var wasEase = s.ease;
      if (s.bad >= 3) { s.ease = true; s.struggle = (s.struggle || 0) + 1; }
      else if (score >= 75) { s.ease = false; }
      Sk.recompute();
      return { struggling: s.bad >= 3 && !wasEase ? true : (s.bad >= 3 && s.bad % 3 === 0) };
    },
    accuracy: function () {
      var a = S.d.skill.answers; if (!a.length) return null;
      return a.reduce(function (x, y) { return x + y; }, 0) / a.length;
    },
    composite: function () {
      var s = S.d.skill, parts = [], wts = [];
      var acc = Sk.accuracy();
      if (acc !== null) { parts.push(acc * 100); wts.push(0.4); }
      if (s.grades.length) { parts.push(s.grades.reduce(function (x, y) { return x + y; }, 0) / s.grades.length); wts.push(0.3); }
      if (s.mini.length) { parts.push(100 * s.mini.reduce(function (x, y) { return x + y.s; }, 0) / s.mini.length); wts.push(0.2); }
      if (!parts.length) return 0;
      var tw = 0, sum = 0; parts.forEach(function (p, i) { sum += p * wts[i]; tw += wts[i]; });
      var base = sum / tw;
      return Math.max(0, base - Math.min(10, s.hints * 0.6));
    },
    raw: function () {
      var c = Sk.composite(), ev = S.d.skill.answers.length + S.d.skill.grades.length * 2 + S.d.skill.mini.length * 3;
      var t = 0;
      if (ev >= 8 && c >= 55) t = 1;
      if (ev >= 22 && c >= 68) t = 2;
      if (ev >= 40 && c >= 80) t = 3;
      return t;
    },
    recompute: function () {
      var s = S.d.skill, nt = Sk.raw();
      if (nt > s.tier) {
        s.tier = nt; s.history.push({ tier: nt, at: Date.now() });
        S.save();
        if (G.UI) { G.UI.tierUp(nt); }
        S.badge('tier_up');
      } else if (nt < s.tier - 0 && Sk.composite() < 40) {
        s.tier = Math.max(0, s.tier - 1); s.history.push({ tier: s.tier, at: Date.now() });
      }
      S.save();
    },
    tier: function () { return S.d.skill.tier; },
    effTier: function () { return Math.max(0, S.d.skill.tier - (S.d.skill.ease ? 1 : 0)); },
    name: function () { return TIER_NAMES[S.d.skill.tier]; },
    progress: function () { // 0..1 toward next tier (approx by composite)
      var t = S.d.skill.tier; if (t >= 3) return 1;
      var lo = [0, 55, 68, 80], c = Sk.composite();
      return Math.max(0, Math.min(1, (c - (t === 0 ? 20 : lo[t])) / (lo[t + 1] - (t === 0 ? 20 : lo[t]))));
    },
    // knobs used across the game
    params: function () {
      var t = Sk.effTier();
      return {
        tier: t,
        speed: [0.8, 1, 1.15, 1.3][t],
        vol: [0.75, 0.95, 1.1, 1.3][t],
        spread: [0.6, 1, 1.4, 2][t],
        news: [1, 2, 3, 4][t],
        tickers: [3, 4, 5, 6][t],
        coach: [3, 2, 1, 0][t],
        boss: [0.7, 1, 1.25, 1.6][t],
        mix: [[0.7, 0.3, 0], [0.35, 0.5, 0.15], [0.15, 0.5, 0.35], [0.05, 0.35, 0.6]][t]
      };
    },
    topicStats: function () {
      var s = S.d.skill.quiz;
      return Object.keys(s).map(function (k) { return { topic: k, c: s[k].c, n: s[k].n, acc: s[k].n ? s[k].c / s[k].n : 0 }; });
    }
  };
})();
