# Valvewise

Click a failure on a plant diagram and see how it spreads, step by step, and where nothing would stop it.

Prototype for CodeBuild 2.0. It prepares a draft for a hazard and operability (HAZOP) review. It does not replace one.

![A cooling valve fails shut and the effect reaches the relief valve](docs/screenshot.png)

## Set it up

### Quickest way: nothing to install

1. On this page, choose **Code**, then **Download ZIP**.
2. Unzip the file. On Windows, right-click it and choose **Extract All**.
3. Open the unzipped folder, then the `public` folder, and double-click `index.html`.

Everything works this way except reading a photo of a diagram.

### Full version: with photo reading

1. Install [Node.js](https://nodejs.org) 20.12 or newer. To check your version, run `node -v`.
2. Get the code. Use the ZIP as above, or [Git](https://git-scm.com):

   ```
   git clone https://github.com/shubh-varshney/Valvewise.git
   ```

3. Open a terminal in the project folder, the one that contains `package.json`:

   ```
   cd Valvewise
   ```

   If you used the ZIP, the folder is called `Valvewise-main`. On Windows, you can open it, type `cmd` in the address bar and press Enter.
4. Optional, for photo reading only: get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). Make a copy of `.env.example` named `.env` and put your key after `GEMINI_API_KEY=`. Never share or upload this file.
5. Start the app. There are no packages to install:

   ```
   npm start
   ```

6. Open http://localhost:8000 in your browser. Keep the terminal open while you use the app, and press Ctrl+C in it to stop.

### If something goes wrong

| Problem | Fix |
| --- | --- |
| `npm` or `node` is not recognised | Install Node.js, then close and reopen the terminal. |
| `Could not read package.json` | The terminal is in the wrong folder. Go to the one that contains `package.json`. |
| PowerShell says running scripts is disabled | Run `node server.js` instead of `npm start`. |
| `EADDRINUSE` | Port 8000 is in use. Add `PORT=8010` on its own line in `.env`, start again, and open http://localhost:8010. |
| `No Gemini key is set` | Do step 4, then stop and start the app. |

To run the tests: `npm test`.

## Try this

1. Choose **Try the demo**. On the diagram, click **V-101**, then **If V-101 fails shut**. The effect moves through the reactor to the relief valve, and a gap is reported: the only temperature safeguard is an indicator.
2. Click the reactor, **R-101**, to work backwards: every single failure that causes trouble there.
3. Choose **Add a trip here**, then **Confirm and run again**. Playback now stops at the trip. Press **Next** to see what happens if the trip does not work.
4. Click the trip and take it out of service. The gap returns.
5. Open **Worksheet**, click **Rate** to place each hazard on the risk grid, and add actions, switch to **Risk matrix**, then follow **Next** to **Layers**, **Actions** and **Report**.

## Features

- **Home page** with a live demo and the five steps of a study. Each step shows its status, and every page has a **Next** button.
- **Build a plant**: drag supplies, valves, pumps, tanks, reactors and safeguards onto a board, join them and press **Run**. Temperature, pressure, level and flow are simulated, and you can break any part while it runs.
- **3D view**: switch the board to 3D to walk around the plant. Fluids have their own colours, tanks fill, pumps turn and the flare lights. It draws the same simulation as the 2D view. It uses [three.js](https://threejs.org) r159 (MIT licence), bundled in `public/vendor/`.
- **Plant review**: runs the plant normally, breaks every part once, lists what goes wrong and when, and suggests changes. Each change is simulated before it is offered. **Send to HAZOP study** turns the plant into a study.
- **Real accidents** on the home page, each with an official or press source, plus a short guide to HAZOP and common questions. Photo credits are in `public/photos/CREDITS.md`.
- **Operating limits and set points**: enter normal values and limits for each vessel. Valvewise warns if a relief valve, alarm or trip is set outside them.
- **Layers**: a simple layer of protection analysis (LOPA). You choose how often the cause happens, how reliable each layer is and the target. It shows the missing protection and the matching SIL band. Example values are for practice only.
- **Study team** recorded in the report.

- **Worksheet** in HAZOP style: equipment, deviation, cause, what happens, safeguards, severity, likelihood, risk and action. Export as CSV.
- **Ratings stay with the engineer.** Valvewise never guesses severity or likelihood. If the path or its safeguards change, the old rating is dropped.
- **Risk matrix**, 5 x 5. It is an example. Use your site's own matrix for real work.
- **Action tracker** with owner, due date and status.
- **Report** with title block, diagram, matrix, worksheet, actions and signature lines. Print it or save it as PDF.
- **Protection view**: indicator, alarm, trip and relief valve shown separately, because they do not protect equally.
- **Live plant view**: pipes flow, tanks fill, heat up and build pressure, gauges move and an alarm panel lights up. It shows direction only (low, normal, high) and only what the rules found.
- **Close a gap in one click**: add a trip where the gap is, confirm the diagram, and the failure runs again and stops at the trip.
- **Playback**: play, pause or step through a failure, and zoom or drag the diagram.
- **English and Hindi**, undo and redo, save and open. Work is also kept in the browser between visits.

![Home page](docs/home.png)

![Plant builder with a cooling failure](docs/build.png)

![The same plant in 3D, overheating](docs/build3d.png)

![Worksheet with ratings](docs/worksheet.png)

## Reading a diagram photo

Choose **New study**, then **Read a photo**. This needs a Gemini API key: see step 4 of the full setup. The image is sent to Google's Gemini API, so do not upload confidential drawings. If the model name is refused, set another image-capable model in `GEMINI_MODEL`.

The result is only a starting point. Fix it in **Edit diagram** and confirm it before any failure can run.

## How it works

| Step | Done by | File |
| --- | --- | --- |
| Read the photo | Gemini | `server.js` |
| Turn the results into the live picture | Code only | `public/live.js` |
| Check, confirm and rate | The engineer | `public/diagram.js`, `public/views.js` |
| Add up the protection layers | The engineer's values, fixed sum | `public/engine.js`, `public/layers.js` |
| Draw the plant in 3D | three.js, from the simulation | `public/plant3d.js` |
| Simulate and review a built plant | Fixed equations | `public/sim.js`, `public/build.js` |
| Trace the failure, find gaps | Fixed rules | `public/engine.js` |
| Word the result | Fixed phrases | `public/text.js` |

AI never decides a consequence. The same diagram and failure always give the same result.

A **gap** is the first hazard on a path with no trip on it or before it. Indicators, alarms and relief valves are listed as safeguards but do not close a gap.

## Limits

- The plant builder is a teaching model: mixed vessels, water-like liquid, one first-order heat-releasing reaction, nitrogen-blanketed vessels, and simple flow limits instead of real pipe hydraulics. It breaks one part at a time and has not been checked against plant data or a commercial simulator. Do not use it for design.
- The failure rules cover direction only (more, less, none), with no quantities or timings. Operating limits only check set points. The tool does not estimate likelihood; every LOPA value is chosen by the engineer.
- One failure at a time. Trips are assumed to work.
- Reverse flow, leaks, corrosion, wrong composition, control loops and human error are not covered.
- The sample plants are invented. The rules have not been validated against a real or published HAZOP.
- Reading real photos has been tested only against a stand-in for Gemini, not the live service.
- The Hindi wording needs review by someone who works in a plant.
