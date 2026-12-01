# Sky Blue: Market Quest — Game Design Spec

A browser game that teaches 10–15 year olds how the stock market works, then how day trading and options work, using **simulated money and fictional companies only**. Runs from `index.html` with no build step and no server, works on laptop, iPad and phone (touch + mouse), and saves progress in localStorage (wrapped in try/catch).

## Hero: Sky Blue
An illustrated, stylized cartoon girl (hand-built inline SVG, not a photo):
- Warm medium-brown skin, round friendly face, light freckles across cheeks and nose, dark brown eyes, confident closed-mouth half-smile.
- Long black **box braids** past her shoulders, parted in the middle, falling in front over both shoulders.
- **Black sunglasses pushed up on top of her head** (signature look).
- **Light sky-blue / periwinkle snap-front pullover** (collar, snap buttons down the placket, ribbed cuffs) over a **dusty pink tee**, light-wash **blue jeans**.
- Expressions (swap mouth/eyes/brows): `happy`, `thinking`, `excited` (big smile, sparkles), `worried`, `shocked`, `proud` (sunglasses flipped down = "boss mode" when she wins big).
- Gentle idle animation (blink, braid sway). She appears as the guide in every dialog box, and a small version sits on the trading desk reacting to P&L in real time.

Personality: smart, funny, a little bit of a show-off but always honest about losses. Catchphrase: **"Plan the trade, trade the plan."** Her move when she wins: sunglasses down.

## Supporting cast
- **Grandma Pearl**: Sky's grandma, a retired floor trader. Wise, warm, drops one-liners ("The market is a device for transferring money from the impatient to the patient").
- **Fomo the Fox**: the comic rival. Always chasing hype, buys tops, panic-sells bottoms. Shows kids what *not* to do. Gets redeemed in the finale.
- Fictional companies (kid-relatable, each with a personality that drives volatility):
  - `BOBA` Boba Bros (bubble tea chain; steady)
  - `PIXL` PixelPets (virtual pet game; volatile)
  - `ZOOM` RocketRide (electric scooters; very volatile)
  - `SNAK` SolarSnack (solar-powered vending; medium)
  - `KICK` KickVault (sneaker resale; hype-driven)
  - `GRWN` GreenGrocer (groceries; boring, low volatility)

## Structure: a city map with 6 districts (chapters)
The main hub is a stylized city skyline map. Each district unlocks after the previous one's boss/quiz. Each chapter = short story dialog → interactive lesson(s) → practice mini-game → 3–5 question quiz → reward.

1. **Lemonade Lane: What Is a Stock?** Running a lemonade stand and selling shares of it to friends. Shares, ownership, why companies sell stock, price = what buyers will pay, supply and demand (drag-the-buyers/sellers mini-game that moves price), market cap, exchanges, tickers. Mini-game: run the stand, issue shares, watch the price react.
2. **Chart Canyon: Reading Charts.** Line chart vs candlesticks (build a candle from open/high/low/close by dragging), green vs red, wicks, volume, trends (up/down/sideways), support and resistance, moving average. Mini-game **"Candle Crystal Ball"**: see a chart, predict up/down, learn that patterns are probabilities, not guarantees.
3. **Day Trade Docks: The Trading Desk.** Live simulated intraday market (1 trading day ≈ 3 real minutes, adjustable speed and pause). Teaches bid/ask and spread, market vs limit orders, going long vs short (short taught as a concept, unlocked later), **stop-loss** and **take-profit**, **position sizing (1% risk rule)**, risk/reward ratio (aim for 2:1), news events that move prices, and closing all positions by the end of the day. Includes a note that in real life you have to be an adult (a custodial account under 18) and that the Pattern Day Trader rule exists.
4. **Mindset Mountain: Trader Psychology.** FOMO, revenge trading, overconfidence, the trading journal. Fomo the Fox makes the classic mistakes. Mini-game: rapid scenarios ("Stock just jumped 30% on a rumor, what do you do?") with feedback. Every trade on the desk can be journaled ("Why did I take this trade?").
5. **Options Observatory: Calls and Puts.** Analogies: a **call** = a concert ticket presale coupon (the right to buy at a locked price before a date); a **put** = phone insurance (the right to sell at a locked price). Strike, premium, expiration, in/at/out of the money, intrinsic vs time value. **Theta decay shown as a melting ice cream cone.** Interactive **payoff diagram builder** (slide the strike, premium and stock price to see profit/loss at expiration). Leverage explained honestly: options can go to $0. Strategies: buying calls, buying puts, covered call (renting out your shares), protective put. Options trading on the desk: the option chain is simplified (3–5 strikes, 2 expirations) with Black-Scholes-ish pricing kept simple.
6. **Boss Tower: Final Challenges.** Story missions with goals and scoring:
   - **Earnings Day**: KICK reports earnings; trade (or hedge with options) around the gap.
   - **Flash Crash**: the market drops fast; survive with stops in place and a drawdown under 5%.
   - **Meme Mania**: PIXL goes viral; Fomo goes all-in; beat Fomo with discipline.
   - Finale: Fomo learns his lesson; Sky earns the "Wall Street Wiz" title.

**Free Trade Mode** (sandbox) unlocks after Chapter 3: an endless desk with all tickers, options after Chapter 5.

## Systems
- **Money**: start with $10,000 of "Sky Bucks" (practice money). The portfolio carries across the desk sessions. A "reset portfolio" option exists.
- **XP and levels** (Rookie → Apprentice → Trader → Pro → Wall Street Wiz), **badges** (First Trade, Stop-Loss Saver, 2:1 Master, Diamond Discipline, Theta Tamer, Fomo Fixer, etc.), and **unlockable outfits/accessories for Sky** (gold sneakers, headphones, a trader jacket, different braid bead colors) bought with XP coins.
- **Trade grading**: every closed trade gets a grade based on *process*, not just profit (stop used? size ≤ 1% risk? followed the plan?). A losing trade with good process can earn an A; a lucky win with no stop gets a C plus a note from Sky.
- **Glossary** ("Sky's Dictionary") unlocks words as they're learned.
- **Price engine**: seeded random walk with per-ticker drift and volatility, intraday volatility smile (busier at open/close), mean reversion, scheduled news events with sentiment shocks, and gap events for earnings. Candles are generated from ticks.
- **Audio**: small WebAudio synth sounds (cha-ching, blip, whoosh), mute toggle.
- **Accessibility**: big tap targets, readable fonts, color plus icons/labels for up/down (not color alone), reduced-motion support.
- **Disclaimer** on the title screen and in settings: educational simulation, not financial advice, fictional companies, real investing requires an adult.

## Look and feel
Bright, modern, "cozy-futuristic": a sky-blue and sunset palette (sky blue `#5BB8FF`, deep navy `#14213D`, sunset pink `#FF7AA2`, gold `#FFC94A`, mint up-green `#2EC27E`, coral down-red `#FF5A5F`). Rounded cards, chunky buttons with press animation, confetti on wins, a parallax city skyline on the map. Fonts from Google Fonts: "Fredoka" for headings, "Nunito" for body. Charts drawn on canvas (custom, no library) for speed and control.

## Tech
- Vanilla JS (ES modules), with `index.html` plus `css/` and `js/` folders. No external JS dependencies. Must also work when opened over `file://` (so no ES module imports that require a server; use plain `<script>` tags in order, with a global `Game` namespace).
- Files: `js/state.js` (save/load, XP, badges), `js/sky.js` (SVG character + expressions + outfits), `js/market.js` (price engine), `js/chart.js` (canvas candles/line/payoff), `js/desk.js` (trading desk UI + orders), `js/options.js` (pricing + chain), `js/lessons/*.js` (chapter content), `js/ui.js` (dialogs, modals, toasts, confetti, sounds), `js/main.js` (router: title → map → chapter → desk).
