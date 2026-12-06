# Sky Blue: Market Quest

An iPad-first browser game that teaches kids ages 10–15 how the stock market works, then day trading and options. Everything uses pretend "Sky Bucks" and fictional companies.

## Play
Open `index.html` in a browser. No install or build step is needed. On iPad, host the files (for example with GitHub Pages) and use Share → Add to Home Screen so it opens full screen.

For local testing:
```bash
python3 -m http.server 8765
```
Then open http://localhost:8765.

## What's inside
- **6 chapters**: Lemonade Lane (stocks), Chart Canyon (candlesticks), Day Trade Docks (orders, stop-losses, 1% risk sizing), Mindset Mountain (trader psychology), Options Observatory (calls, puts, theta, payoff diagrams) and Boss Tower (Earnings Day, Flash Crash, Meme Mania).
- **Live trading desk** with a simulated price engine, process-based trade grades, options chain, and Free Trade Mode.
- **Leaderboard**: a local "Quest Ladder" where Sky Blue climbs past fun rival characters as her Quest Score grows, plus personal records, top trading days and a score-over-time chart. Everything stays on the device.
- **Adaptive difficulty**: Beginner → Explorer → Challenger → Pro, based on quiz accuracy, trade grades and mini-game results. A Parent view sits in Settings behind a 3-second hold.

See `DESIGN.md` for the full design.

*Educational simulation, not financial advice.*

## Offline play
`sw.js` (a service worker) saves the game on the device the first time it loads over https, so the Home Screen app works with no internet. When the device is online, it always fetches the newest files, so updates still arrive. **If you add a new file to the game, add it to the `FILES` list in `sw.js`.** The app icon is generated from Sky's drawing by `node icons/make-icon.js`.
