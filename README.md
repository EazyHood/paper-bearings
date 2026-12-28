# Paper Bearings

**“Put the boat just to the left of the lighthouse.”** Two people face the same harbour from opposite seats. Both follow the sentence. The boat ends up in two different places.

[Open the workshop](https://eazyhood.github.io/paper-bearings/?lang=en) · [Abrir en español](https://eazyhood.github.io/paper-bearings/?lang=es) · [Offline kit](https://github.com/EazyHood/paper-bearings/releases/latest/download/paper-bearings-kit.zip) · [Classroom plan](guide/lesson.md)

![The illustrated harbour as seen by the person reading the note](guide/harbour.jpg)

A bilingual writing workshop for ages 11–15. A writer hides a destination and sends one direction. A reader places a boat, can mark a second plausible spot and underlines the words that guided them. The writer sees the reading before revising for another person. A reader who needs to pass can return the device without recording a guess. An accurate guess can still leave a useful question.

## The second mark · 1.1.0

For this version, open `docs/index.html` locally. The web links above point to the public release, which can differ from this source. In a kit built here, start with `CLASS-EN.html` or `CLASE-ES.html`. Both use the current tab.

Go to **Teacher’s kit → Open reading table**. Eight fictional writers leave just six comparable pairs. Four first choices hit the target in both rounds. Switch to **All marks**. Two alternatives disappear, one appears. Select the **2** in the second row and first column of **Paired readings** for a question to take back to the writers. [How to read the evidence](guide/readings.md).

For comparable first encounters, reserve three new readers per writer, one per phase. Have them work on another activity out of sight and earshot until their turn. An exchange between two pairs is useful practice.

For your own class, start an empty record. Enter marks from paper or open each writer’s private JSON journal. The app checks the pairing and counts. The teacher checks that the writer, task and reader meet the conditions. **Save record** downloads the private data. **Group summary** produces a separate, static copy. Keep small-group results private if a reader could be identified.

**En español** Abre **Para docentes → Abrir mesa de lectura**. Prueba con **Todas las marcas** y pulsa una cifra de la tabla **Lecturas emparejadas**. Para comparar las tres fases, reserva un lector nuevo para cada una, sin observar antes la actividad. Para trabajar con las fichas de tu grupo, elige **Crear registro**. [Cómo leer los resultados](guide/readings.md#la-segunda-marca).

## Try a note

1. Use the reader’s own left to place the boat beside the lighthouse. Turn the harbour. Find the flag the writer meant.
2. Test three rewrites. A row can leave two answers. “Left” changes with your seat. The row of the lighthouse and the column of the boathouse meet at one mooring from either side.
3. Move to a new harbour with a buoy. Select a row and a column and test the crossing. Keep a reflection sheet if you like.

These three prepared choices have explicit geometric interpretations. People interpret the free writing in **Work in pairs**. There is no algorithm grading sentences.

## Teach it

For an unaided first attempt use the [direct pair link](https://eazyhood.github.io/paper-bearings/?mode=pair&lang=en) or [entra en pareja](https://eazyhood.github.io/paper-bearings/?mode=pair&lang=es). The teacher can introduce the lighthouse example after the first attempt. One shared screen is enough. **Cover the screen** before passing it across. With two devices, exchange the small files manually. [Teacher’s kit](https://eazyhood.github.io/paper-bearings/?mode=teacher&lang=en) includes two fictional readings. Keep that worked example and the top of page 5 covered until after the new harbour (B).

| What to do | File | Who should see it |
|---|---|---|
| Keep the destination and history | `paper-PRIVATE-journal-….json` | Writer |
| Send this version | `paper-note-….json` | Reader |
| Return the interpretation | `paper-reply-….json` | Writer |
| Read or print a result later | `paper-PRIVATE-journal-en.html` or its ES equivalent | Writer or teacher |

The three workshop JSON filenames for each note share an eight-character suffix. Each rewrite gets a new code. Use **Open file** for a note or journal and **Open reply** to attach the return. A reply opened first asks for its matching journal. Download the updated journal each time. When the most recent note has a response, the name includes `reviewed`. The copy for reading is a static document and cannot resume a round.

**No devices in class?** Print [five pages in English](guide/paper-kit-en.pdf) or [cinco páginas en español](guide/paper-kit-es.pdf) single-sided. Cut out the maps and slips. The writer and reader charts have already been turned relative to each other. Keep them upright at each seat. To compare a reply with the hidden target, line up the three landmarks. The reply’s text should be upside down from the writer’s seat.

**En español** Abre [el taller](https://eazyhood.github.io/paper-bearings/?lang=es) o descomprime el paquete y abre `paper-bearings.html`. Elige ES. [Guía de inicio](guide/start.txt) · [Actividad y evaluación](guide/lesson.md#español) · [Recortables](guide/paper-kit-es.pdf).

## Access and privacy

- Tab to the chart. Arrow keys explore from your seat. Enter or Space chooses a mooring. Flat map provides text labels and works without WebGL 2. The system’s reduced-motion preference skips the turn.
- Open the extracted HTML in a modern browser with JavaScript. Phone file viewers sometimes show a preview instead of running the app. Use the hosted page or print kit in that case. The page is self-contained. For reliable offline reopening, keep the file.
- No accounts, background sync, analytics, cloud storage or automatic saving. Work lives in the current tab. Check your downloads before leaving. Files are plain text. Use invented details, omit names and share only with the intended partner. During a shared pass, the practice page and file controls are hidden. A sealed screen relies on people respecting the handoff. Files do not authenticate a reader.
- The private class file keeps case numbers, marks, prior-exposure and task checks, chart indices and the note codes used to reject duplicate imports. Anyone with the original journals can link those files. Keep them private. A journal may contain the students’ own words. No sentence, chosen location or comment is copied into the class register.
- Loading the hosted site makes a normal request to GitHub Pages. The app blocks network connections, packages its models, type and printable sheets locally, and never posts a note. The research links in the teacher guide open online if selected.

## Build and verify

Node.js 22.2 or newer and npm. Builds were checked with Node 24.16.0. Start from the repository root.

```sh
npm ci
npm run verify
npm run kit
npm start
```

Open [localhost](http://127.0.0.1:4924/). The production artifact is `docs/index.html`. The archive and SHA-256 file go to `out/`. The application does not need a server after the build.

For low-overhead classroom use, the teacher links in the kit point directly to `paper-bearings.html?mode=readings&lang=en` and `paper-bearings.html?mode=readings&lang=es`. These open without creating a 3D context. The optional solo and pairs activities can use one later in the same tab.

The ordinary build embeds the two supplied PDFs. To regenerate them, use Python 3.11+ in an isolated environment after `npm ci`. Run `python -m pip install -r tools/print-requirements.txt`, `python tools/print-kit.py`, then repeat verification and packaging. The PDF tool uses the app’s landmarks and seat transformation. It checks text bounds, overlaps and page order. The [verification notes](guide/verification.md) describe what these tests establish and what remains untested.

## Why this design

[Barrier activities](https://www.terc.edu/edge/wp-content/uploads/sites/30/2023/09/Barrier-Game_Educator-Guide.pdf) give directions a real recipient. [Sato and Matsushima’s third experiment](https://pubmed.ncbi.nlm.nih.gov/17037450/) motivated the feedback step. Neither source evaluated this project. The contribution here is the combination of opposing seats, a second plausible interpretation, a marked phrase and a revision tested with someone new.

## Credits

Created for [ConstructEd 2026](https://constructed-2026.devpost.com/) under EazyHood’s direction. The entrant set the brief and quality goals and authorized the release. OpenAI Codex selected the specific problem and developed the concept, software, original procedural artwork, bilingual lesson, examples, tests, writing and release materials. The example readers are fictional. No claim of classroom adoption or measured learning gains is made.

Original project files use the [MIT license](LICENSE). The build embeds [Three.js](https://github.com/mrdoob/three.js) under MIT and [Fraunces](https://github.com/undercasetype/Fraunces) and [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) under the SIL Open Font License, distributed through Fontsource. See **About & credits** in the workshop for the notices. The illustrated boats, landforms, trees, building, lighthouse and cutouts come from project code.
