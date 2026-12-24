# Valvewise

Click a failure on a plant diagram and see how it spreads, step by step, and where nothing would stop it.

Prototype for CodeBuild 2.0. It prepares a draft for a hazard and operability (HAZOP) review. It does not replace one.

![A cooling valve fails shut and the effect reaches the relief valve](docs/screenshot.png)

## Run it

You need [Node.js](https://nodejs.org) 20.12 or newer. There is nothing to install.

```
npm start
```

Open http://localhost:8000. To run the tests: `npm test`.

You can also open `public/index.html` directly. Everything works that way except reading a photo.

## Try this

1. On the **Cooled reactor** sample, click **V-101**, then **If V-101 fails shut**.
2. The effect moves through the reactor to the relief valve. Valvewise reports a gap: the only temperature safeguard is an indicator.
3. Open **Edit diagram**. Add a **Trip**, choose **Connect from this part**, and click the reactor.
4. Confirm the diagram and run the same failure. The gap is closed.
5. Choose **Run every failure** for the full worksheet, in English or Hindi. Export it as CSV or print it.

## Reading a diagram photo

Copy `.env.example` to `.env`, add a Gemini API key, and restart. The image is sent to Google's Gemini API, so do not upload confidential drawings. If the model name is refused, set another image-capable model in `GEMINI_MODEL`.

The result is only a starting point. Fix it in **Edit diagram** and confirm it before any failure can run.

## How it works

| Step | Done by | File |
| --- | --- | --- |
| Read the photo | Gemini | `server.js` |
| Check and confirm | The engineer | `public/app.js` |
| Trace the failure, find gaps | Fixed rules | `public/engine.js` |
| Word the result | Fixed phrases | `public/text.js` |

AI never decides a consequence. The same diagram and failure always give the same result.

A **gap** is the first hazard on a path with no trip on it or before it. Indicators, alarms and relief valves are listed as safeguards but do not close a gap.

## Limits

- The rules cover direction only (more, less, none). There are no quantities, timings, likelihoods or risk rankings.
- One failure at a time. Trips are assumed to work.
- Reverse flow, leaks, corrosion, wrong composition, control loops and human error are not covered.
- The sample plants are invented. The rules have not been validated against a real or published HAZOP.
- Reading real photos has been tested only against a stand-in for Gemini, not the live service.
- The Hindi wording needs review by someone who works in a plant.
