# Decisions

Taken by the conductor without asking Gökhan. Newest last.

| Date | Decision | Why |
|---|---|---|
| 2026-12-27 | Fonts are served from `public/fonts` instead of Google | same files, faster, and no visitor data goes to a third party |
| 2026-12-27 | Reference images are taken with all fonts loaded before the scene is built | legacy sometimes writes the board text with the fallback font, depending on which file arrives first |
| 2026-12-27 | The baseline is split into the sets `main`, `scene` and `portfolio` | each track can be measured before the page is put together |
| 2026-12-27 | Section ids, `#ozet` and saved setting keys stay as in legacy | old links and saved settings keep working, and the comparison needs no mapping |
| 2026-12-27 | Dev routes are compiled into a separate `build-dev/` for comparisons | the real build stays free of them |
| 2026-12-27 | Only one close view can be open at a time | legacy lets some of them overlap by accident, which nobody can want |
| 2026-12-27 | An item in the gripper stays in the hand when the robot is called back | in legacy it jumps |
| 2026-12-27 | Laptop pages and the speaker loop were ported with 1.3 instead of 1.4 | they were needed to type the scene |
| 2026-12-27 | The night ground colour is in `tokens.css` | the page needs it before the scene has loaded |
| 2026-12-27 | Prettier is used only from outside the project | no extra dependency |
| 2026-12-28 | The face port is compared pixel by pixel with legacy, both with the same random numbers | the engine depends on nothing but random numbers and the clock, so no tolerance is needed |
| 2026-12-28 | A fault of legacy is not ported: the face throws after 45 seconds without a visitor | it is an error, not a behaviour |
| 2026-12-28 | Parts of the face engine the site never uses are left out | less code to load |
| 2026-12-28 | A tap on the model is handled before the model is let go, as in legacy | otherwise one edge pixel of the old slide stays |
| 2026-12-28 | Dragging, tapping and driving are part of the `scene` comparison, cursor shapes included | they were not covered by still images |
| 2026-12-28 | Failures on GitHub are written as public notes with the `github` reporter | the logs need a login, the notes do not |
| 2026-12-28 | The 404 page is a static file, as in legacy, plus one English line | it must work without any script |
| 2026-12-28 | The canvas of the robot's face is in the page from the start, its engine loads with the scene | the robot in the 3D scene shows the same canvas |
| 2026-12-28 | Pressing "Kilitle" in the box demo always changes the lock | in legacy the first press did nothing, because the board starts locked and the demo open |
| 2026-12-28 | Parts outside the picture are no longer drawn; the comparison accepts fewer draw calls, never more | transitions went from 108 to 85 calls with the same picture; the budget is 90 |
| 2026-12-28 | WebGL is probed before the engine and the models are downloaded | visitors without it save about 2 MB |
| 2026-12-28 | The browser tests use the full Chromium instead of the headless shell | it draws with the graphics card, so the check takes 2.5 instead of 5 minutes |
| 2026-12-28 | 2.1 is done by the conductor, 2.2 by Antigravity | 2.1 needs routes and shared content, which only the conductor may change |
| 2026-12-28 | GitHub runs the browser tests on four machines, at one pixel density and with longer waits | they have no graphics card; the job ran into its limit of 15 minutes |
| 2026-12-28 | Project pages are reached by a full page load; the project titles on the home page are the links and look as before | no 3D scene has to be taken down and built again on the phone, and the approved look stays |
| 2026-12-28 | Project pages use only texts that already exist, the longer ones come from the apps on the phone of the first screen | no invented facts |
| 2026-12-28 | CrewUp "Ödeşildi" is "All settled" in English | the only word without an English text |
| 2026-12-28 | On devices where every frame is slow, transitions keep to real time and the picture gets smaller sooner | legacy went into slow motion for minutes there; normal devices do not change |
| 2026-12-28 | In the Tab order the pause button and "Aşağı in" come after the texts of the first screen | that is the order on the screen; the picture is the same |
| 2027-01-01 | The browser tests also run in Playwright's WebKit at the size of an iPhone 16 Plus with touch | it finds faults of Safari's engine; it is not Safari on iOS and does not replace 1.8 |
| 2027-01-01 | In WebKit the links take the focus directly in the Tab test | Safari's Tab key leaves out links by default and no key in Playwright changes that |
| 2027-01-01 | The button that opens the quick view takes the focus itself | Safari does not focus a tapped button, so closing lost the place on the page |
| 2027-01-01 | Every project card ends with a button "Proje sayfası" / "Project page"; the comparison with legacy hides exactly these links | Gökhan asked for them, legacy has none, and everything around them must stay as it was |
| 2027-01-01 | Models are packed without rounding into a text file | web servers compress text by themselves, so no browser needs a new feature; 495 KB became 280 KB |
| 2027-01-01 | Only the studio light became WebP, without loss; the grain picture followed in 4.5, the rooms stay as they are | compressing must not change the look |
| 2027-01-01 | The five Turkish letters have their own small font files, cut from the old ones | four files of 15-25 KB were loaded for five letters |
| 2027-01-01 | three.js 0.128 is built from its single files instead of the bundled one | the same version and code, without the parts nobody uses |
| 2027-01-01 | The scene deletes all its graphics objects on `pagehide`, unless the browser keeps the page for the way back. It then does not force the context loss | Measured in WebKit: some 300 MB lost per reload without it, some 45 MB with a forced loss, none this way |
| 2027-01-01 | The picture for moving frames has the size of its largest use, and the refined pictures are freed while something moves | 4.4: graphics memory at 430x932 and scale 3 went from 248 to 183 MB at rest and 162 MB in every transition, same picture |
| 2027-01-01 | The canvas smooths its own edges only on screens with less than 1.5 pixels per point | the finished picture is smoothed already; on the phone this cost 43 MB |
| 2027-01-01 | Left out of 4.4: freeing the smoothing buffers at rest, loading room pictures on demand, a smaller format for the sum of the refined picture | the first two risk a stutter when something starts to move, the last one visible bands |
| 2027-01-01 | The robot and the laptop load after the board stands; the opening ends when they are there | 280 KB that the first picture does not need; a stop chosen earlier waits |
| 2027-01-01 | Left out of 4.5: preparing the shaders later | they take about 2 s on the slowed test machine, but then the lights of the board would stutter in the opening |
| 2027-01-01 | Where a colour is changed on purpose, the change is applied to the copy of `legacy/` that is photographed (`tests/baseline/corrections.ts`) | the limit stays at 0.1% and everything else is still compared with the original |
| 2027-01-01 | In the face and speaker views the header has its plain ground, and on wide screens the texts beside the speaker are hidden | header and texts lay on the bright robot head or the dark laptop, down to a contrast of 1.04 |
| 2027-01-01 | The letters "GA" and "T" in logos and the drawn taskbar icons are not measured | WCAG 1.4.3 exempts logos and decoration |
| 2027-01-01 | After a lost graphics context the scene is built again instead of restored | most pictures are kept only on the graphics card since 4.4; the page looks the same afterwards, compared in three engines |
| 2027-01-01 | What a visitor asks for before the scene can do it waits; a new choice of a stop takes it back | before, such a press was lost |
| 2027-01-01 | `leave.spec.ts` allows at most three empty textures instead of exactly three | the third exists only if something was drawn before its picture had arrived; fewer is not a leak |
| 2027-01-01 | Pin legends, voltages, key caps, the GA and T marks, the small code picture and the example vote numbers are not editable in the panel | they are part of the drawing, not text about Gökhan; everything else a visitor can read is data |
| 2027-01-01 | The scene is also built again when the graphics card is taken away while it is being built | first judged impossible; a test showed the page fell back to its texts for good |
| 2027-01-01 | Tests press pause once React has taken over the button, and stop the scene before they look at one stop | on a machine without a graphics card the page is slow enough for a press to be lost or the scene to go on; no check was made weaker |
| 2027-01-01 | The contrast test of the close views is three tests with the time limit of the other tests | one test for five views did not fit into 90 s without a graphics card; what it measures is the same |
| 2027-01-01 | `/` is Turkish and `/en/` English; the button changes the address without loading the page again, and the title and addresses in the head follow | each page needs its own correct canonical address, and a navigation would start the scene anew |
| 2027-01-01 | A saved choice of English wins on `/`, but a saved choice of Turkish does not change `/en/` | `/` is the address people know; `/en/` is a choice by itself |
| 2027-01-01 | "Gönder" runs the content check and the build; the long browser tests run on GitHub after the push | the full check takes ten minutes on this computer, and texts from the panel can only break what the check and the build see |
| 2027-01-01 | In the preview, pages and changes of content take turns | a change in the middle of a page mixed old and new modules and broke the first page |
| 2027-01-01 | Drafts carry the time of their last save; an older one is refused and offered for joining | a second window silently overwrote the first |
| 2027-01-01 | The preview shows a project only after the server has accepted it | an unfinished draft has no page, and the error page of the development server was shown |
| 2027-01-01 | "Siteye ekle" makes an entry visible at once | an entry that is public but not on the site helps nobody; before, it stayed hidden |
| 2027-01-01 | Tests take the expected texts, orders and numbers from the content | Gökhan changes them in the panel, and that must not turn GitHub red |
| 2027-01-01 | The browser tests run on ten machines per engine, the panel on its own | a part took up to 12 minutes |
| 2027-01-01 | No finding of 4.10, 4.11 and 4.12 was rejected | 21 findings, each reproduced or provable from the code |
| 2027-01-02 | Moving frames differ from `legacy/` on purpose: they are compared with their own settled frame (`tests/shadows/measure.ts`). Settled frames still have to match `legacy/` within 0.1% | Gökhan saw hard, stair-stepped shadows jump to soft ones whenever something stopped |
| 2027-01-02 | The comparison with `legacy/` switches the old shadows on in moving frames | so the pose, colours and everything else in them stay checked at 0.1%; only the shadows themselves are left to the new measurement |
| 2027-01-02 | Moving frames draw the sun from 16 points and the sky from 16 directions in one call per object, instead of a wider filter on one shadow map | tried first: searching for what throws the shadow and widening the filter left holes, dots and lost shadows at contact points. Real shadows from many points need no guessing, and draw calls fall from 85 to 73 |
| 2027-01-02 | No noise in the filter: two neighbouring pixels look at different points and share the result | noise would crawl over a moving picture |
| 2027-01-02 | The mirrored picture on the floor keeps its old shadows at rest | with the new ones the settled robot differed in 0.14% of the pixels |
| 2027-01-02 | Left different: the settled picture is slightly out of focus in front and behind, and has a fine surface grain | both belong to the settled picture, not to its shadows; grain would flicker in motion |
| 2027-01-02 | All shaders are prepared at the same time and without blocking the page (`programs.ts`) | the longer shadow shaders made the scene arrive after 10.7 s instead of 3.4 s on this PC and six WebKit tests ran out of time. Three.js waits for each program before it starts the next. Now it arrives after about 2.4 s |
| 2027-01-02 | The shader adds up the looks in a loop over uniforms, with no turns when the result is not wanted | written out 16 times it drew as fast but the scene arrived 3 s later; constants in a list took 14 ms a frame. Browsers on Windows run the loop even behind an `if` that is false, which cost 3 ms a frame until the loop itself was told to stop |
| 2027-01-02 | Lamps on the board keep one steady light while the picture settles | each pass has its own light, so they went dark for three frames near the end. This was so before this task too |
| 2027-01-02 | Rejected from the review of 5.1: a steady 30 Hz screen counts as a slow device | true before this task for the size of the picture, and without harm for the shadows: the lowest step has no stair steps and looks alike. The time between frames cannot tell a slow screen from a slow device |
| 2027-01-02 | Rejected from the review of 5.1: two small lists per pass while the picture settles | 32 passes after a movement, not a hot path; those in moving frames are gone |
| 2027-01-02 | Devices without any graphics card keep one shadow map per light in moving pictures, with a smooth filter of 16 samples | there the processor draws, and 16 to 32 views took 615 ms a frame instead of 225; tests on GitHub ran out of time. Edges are smooth, but the darkness still changes when the picture settles. Four looks instead of eight were tried first: bands showed in the shadows. Such devices are known from the start, so nothing switches while the page is used. The choice is made when the shaders are put together: chosen while drawing, every branch still cost time there, taken or not |
| 2027-01-02 | Rejected from the review of 5.3: old devices with WebGL 1 get the wider filter too | on purpose: no device may show stair-stepped edges. Without WebGL 2 nothing else is smoothed either |
| 2027-01-02 | Rejected from the review of 5.3: without a graphics card the lamps of the board still change a little while the picture settles | as before this task; a steady light needs the large map that is left out there |
