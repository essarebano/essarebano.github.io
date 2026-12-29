# Research: A living city simulation

Done on 29 December 2026 for [spec.md](spec.md).

**How far to trust this.** The environment blocked most websites, so claims from the web rest on search excerpts, not on whole pages. Code repositories and their licenses were read directly. Measurements were made in this repository. Before a fact is shown to visitors, someone has to open its source. That matters most for the [local facts](#5-local-facts).

## 1. What we already have

The wallpaper is about 10,000 lines in `apps/web/src/desktop/wallpaper/`. It is a good stage and not a simulation.

| It has | It lacks |
| --- | --- |
| Hours, sky, sun, lamps and lit windows | Months, seasons and years |
| Rain, puddles and a flood with a story of its own | Warnings, wind, heat, drought and damage |
| Traffic, trains, and people who walk between real doors | Residents. A walker is a role that disappears at the door. |
| Five city events and four small encounters | Causes. Events come from a shuffled list. |
| Buildings, a village and a settlement in fixed places | Growth, wear and loss |
| The same plan of days for the same seed | Memory between visits |

Measured with Node in this container. Drawing on a graphics card is not included.

| Measurement | Result |
| --- | --- |
| Fixed shapes in the city | 4,679 boxes, 556 tubes, 11 balls and 706 clumps of leaves |
| Moving shapes at the busiest moment of one wallpaper day | 20,244 |
| Vehicles, joggers and runners, and people on foot, at most | 432 and 416 |
| Moving the city one step, and listing its shapes | 0.4 ms and 2.2 ms |
| Listing the whole fixed city again | about 1 ms |
| A throwaway population model, 90 groups for 100 years | 1.0 ms, or less than 1 µs a month |

Three findings shape the plan:

- **The numbers are nearly free. The picture is the cost.** One changed building can mean a new list of the fixed city without a visible pause.
- **`chance()` uses `Math.sin`.** That is fine for a wallpaper. A shared city would drift apart between browsers (see [decision 4](#decision-4-exact-and-repeatable-numbers)).
- **Places are fixed numbers in many files.** Roads, doors and walking routes assume today’s buildings. Lots can change, but roads should not.

The [roadmap](../../docs/portfolio-os/ROADMAP.md) has kept a place for this. E02 in [#16](https://github.com/essarebano/essarebano.github.io/issues/16) waits for the owner to choose a concept for an interactive simulation.

## 2. Similar projects

| Project | What it shows us | License |
| --- | --- | --- |
| [Micropolis](https://github.com/SimHacker/MicropolisCore), the open version of SimCity from 1989 | The classic loop of zones, demand and disasters, now in the browser | The engine is GPL v3 with extra terms, and the name is a trademark |
| [micropolisJS](https://github.com/graememcc/micropolisJS) | The same in JavaScript | GPL v3 with extra terms |
| [IsoCity](https://github.com/amilich/isometric-city) | A polished builder made with Next.js and a canvas | MIT |
| [CitySim.js](https://github.com/dgreenheck/simcity-threejs-clone) | A builder made with three.js. Its README says it has no mobile support. | MIT |
| [Cities: Skylines](https://www.gamesradar.com/cities-skylines-2-removes-the-agent-limit-finally-letting-city-builder-fans-utterly-melt-their-machines) | Follows single citizens, up to a hard limit of 65,536 in the first game | Closed |
| [RimWorld](https://gamedeveloper.com/design/how-i-rimworld-i-fleshes-out-the-i-dwarf-fortress-i-formula) | A “storyteller” picks events to keep a rising and falling tension, and eases off when players struggle | Closed |

Browser city builders are common, so another one would not stand out. None of these is about one recognizable Philippine city, about being understood, or about telling the story afterward. That is the gap to aim for.

No code or art from these projects will be used. Copying from Micropolis would also bring its GPL terms into an MIT codebase.

## 3. Lessons from city games

**Rules carry opinions.** SimCity’s designer [drew on](https://www.bunkhistory.org/resources/3770) Jay Forrester’s *Urban Dynamics* (1969). A [1994 article](https://prospect.org/1994/04/01/seductions-sim-policy-simulation-game/) says that model had no empirical basis and no geography, and reports a player’s complaint about SimCity’s hidden bias against mixed-use streets. Policymakers read the model as an argument [against low-income housing programs](https://www.inkl.com/news/what-s-the-best-way-to-halt-the-march-of-urban-decay-playing-simcity). How much of it ended up in SimCity is not clear. Our city will have opinions too, so it shows them.

**Poverty is easily drawn as a nuisance.** In SimCity (2013), homeless people were yellow figures who [lowered happiness and land value](https://www.businessinsider.in/this-guy-wrote-a-600-page-book-about-homelessness-in-simcity/amp_articleshow/45901918.cms). Players filled forums with ways to get rid of them, which an artist collected in a 600-page book. A model that counts poor residents as a cost teaches that lesson. Ours counts rent, distance and drainage as the problem.

**Disasters need care.** One review found that games such as SimCity can [teach people about hazards and preparation](https://www.preventionweb.net/publication/stop-disasters-20-video-games-tools-disaster-risk-reduction). A piece on serious stories warns that showing a tragedy and then [playing on as if nothing happened](https://gamedeveloper.com/game-platforms/the-unavoidable-conflict-of-serious-storytelling-in-video-games) feels tasteless. So damage stays, recovery is the longer part of the story, and catastrophes earn no points.

## 4. Lessons about stories

**Players write half of it.** RimWorld’s designer says such games work through [apophenia](https://gdt.stanford.edu/how-do-you-create-apophenia/), our habit of seeing intent where there is none. The game shows clear events and leaves the feelings to the player. So simulate only what a visitor can notice and retell.

**Something has to choose.** James Ryan’s [dissertation](https://escholarship.org/content/qt1340j5h2/qt1340j5h2.pdf) is about stories that emerge from simulations. [One summary](https://emshort.blog/2019/05/28/curating-simulated-storyworlds-james-ryan-ch-6f/) of its argument is that good ones differ from bad ones by whether someone cares enough to select and retell them. He calls the search for good sequences story sifting.

**Small written pieces travel well.** A [storylet](https://emshort.blog/tag/storylets/) is a short piece of text with conditions for when it fits and effects on the world. The program can pick the [most fitting one](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/) at each moment.

Our stories combine the three: a record of real causes, written pieces that match it, and a chronicle that selects.

## 5. Local facts

These inspire the model and are never shown as facts about this made-up city.

| Topic | Fact | Use |
| --- | --- | --- |
| A city can shrink on paper | Makati counted 629,616 people in 2020. Ten barangays then moved to Taguig after a court ruling, and the count for the same year became 292,743. The 2024 count is [309,770](https://www.citypopulation.de/en/philippines/luzon/admin/n_c_r_4th_district/137602__makati). | Decline is not only a disaster. A border dispute could be a later story. |
| Fewer births | The 2025 national survey found [1.7 children per woman](https://psa.gov.ph/content/fertility-steadily-declines-results-key-indicators-2025-national-demographic-and-health), and press reports give [1.4 for the capital region](https://www.gmanetwork.com/news/topstories/nation/989057/philippines-fertility-rates-decline-psa/story/). Holding a population steady takes about 2.1. | Without newcomers, the city slowly shrinks and ages. |
| Seasons | Metro Manila has a [Type I climate](https://pidswebs.pids.gov.ph/CDN/PUBLICATIONS/pidseid0502.pdf), dry from November to April and wet for the rest of the year. | The weather year |
| Wind signals | Since 2022 they start at [39, 62, 89, 118 and 185 km/h](https://bagong.pagasa.dost.gov.ph/index.php/press-release/108). | Typhoon strength |
| Rain colors | [Yellow from 7.5 mm, orange from 15 mm and red over 30 mm an hour](https://newsinfo.inquirer.net/654913/pagasas-color-coded-warnings/amp) | Rain and flood strength |
| Heat | Danger starts at a [heat index of 42 °C](https://mb.com.ph/2026/03/24/feeling-the-heat-heres-what-the-heat-index-means), and extreme danger at 52 °C. | The hot season |
| Floods | In September 2009, one station in Quezon City measured [455 mm of rain in 24 hours](https://dil.bosai.go.jp/disaster/2009philippine/10-1e.html). | The size of a rare storm |
| Earthquakes | The West Valley Fault crosses several cities, Makati included. A 2004 study of a magnitude 7.2 quake expected [170,000 collapsed houses](https://newsinfo.inquirer.net/709030/the-big-one-could-kill-34000), and fires after it. | Damage by building age, and fire as a follow-up |
| Relocation | Studies find that families moved far away gain [shelter but lose income and access](https://opinion.inquirer.net/123065/why-in-city-resettlement-is-best). In Bulacan, many [still looked for work in Manila](https://newsinfo.inquirer.net/876700/little-comfort-for-settlers-in-farmlands-converted-into-relocation-sites). | Costs of the housing choices |
| Traffic | A 2018 study put its cost at [₱3.5 billion a day](https://newsinfo.inquirer.net/970553/jica-traffic-congestion-now-costs-p3-5-billion-a-day-metro-manila-traffic-jica-cost-of-traffic) in Metro Manila. | Travel time as a cost to families |

## 6. Decisions

### Decision 1: Watch and choose, instead of building

**Chosen.** The city runs by itself. The visitor observes, asks why, and answers a few large choices.

**Why.** Most visitors have minutes, not hours. The wallpaper is already worth watching. A builder needs free roads, which the art and the walking routes don’t support, and many better ones exist.

**Also considered.** Only watching is simpler, but gives social issues no weight. A full builder is close to a second project.

### Decision 2: Count groups, show samples, name a few

**Chosen.** Three levels. Whole-number groups hold every resident by district, income and age. The people on screen are a sample of them. About 40 households have names and stories.

**Why.** Groups are exact, cheap and easy to test. The screen can hold a few hundred people, and a visitor can care about a handful. Following every person is what limits larger games, and visitors could not see the difference here.

### Decision 3: Months for the model, days for the eye

**Chosen.** The model moves in months. One shown day stands for one month.

| Speed | One shown day | One year | On screen |
| --- | --- | --- | --- |
| Live | 2 minutes | 24 minutes | Everything moves as on the wallpaper |
| Quick | 20 seconds | 4 minutes | The day passes quickly, and traffic keeps its normal pace |
| Years | none | 30 seconds | Steady light, seasons, and buildings that change |

**Why.** A real day-by-day year at the wallpaper’s five minutes a day would take 30 hours. Day and night at the fastest speed would alternate every 2.5 seconds. That is slower than the [three flashes a second](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) that can cause seizures, but it is tiring to watch, and lightning would come on top. A storm is shown as the one day that marked its month.

### Decision 4: Exact and repeatable numbers

**Chosen.** Whole people, a random number generator made of integer steps, a separate stream for each system, and only `+ − × ÷` and tables in the model.

**Why.** JavaScript engines [can disagree about `Math.sin`](https://rapier.rs/docs/user_guides/javascript/determinism) and similar functions, while basic arithmetic is [reliable in practice](https://arxiv.org/pdf/1705.09704). Whole people let the causes add up exactly. Separate streams mean that a new kind of weather does not change every story.

### Decision 5: No worker

**Chosen.** The model runs on the page itself.

**Why.** A month takes about a microsecond in the throwaway model. Even if the real one is a thousand times slower, it fits between two pictures. The [security rules](../../docs/portfolio-os/SECURITY.md) allow workers only for proven heavy work. This also avoids shared memory, which needs [response headers that GitHub Pages does not offer](https://github.com/orgs/community/discussions/13309).

### Decision 6: Loops that can grow and shrink a city

**Chosen.** Tune at least four loops on purpose, and prove their range with hundreds of runs before drawing anything.

- **Boom**: jobs bring people, people bring shops, shops bring jobs.
- **Squeeze**: growth raises rents, rents push families out, and workers become scarce.
- **Neglect**: a smaller budget weakens drains and roads, damage grows, people leave, and the budget shrinks.
- **Renewal**: low rents bring newcomers and small shops, and empty lots get reused.

**Why.** The throwaway model only wandered. Four cities that started with 18,000 people stayed between 14,600 and 22,700 for a century, without a clear rise or fall. That would be dull to watch, so it is the largest risk to the idea and the first thing to test.

### Decision 7: Every change carries its causes

**Chosen.** Each step writes records with a size and causes. The “why” panel, the choices and the chronicle all read the same records.

**Why.** One source for the numbers and the stories means that they can’t disagree. A test can check that the causes add up.

### Decision 8: A pacing rule with limits

**Chosen.** Conditions in the city decide what is possible. The pacing rule only picks among those, leaves rest after a catastrophe and favors what has not been seen.

**Why.** Pure chance gives long gaps and pile-ups. A director that forces drama would make the reasons untrue.

### Decision 9: A separate app that shares the art

**Chosen.** `apps/city` for the page, `packages/city` for the model and `packages/city-art` for the drawing that the wallpaper and the city share. It builds into the same site at `/city/`, as Storybook does at `/storybook/`.

**Why.** It stands on its own in the code and in its address, and still gets the same checks, approval and releases. It can move to its own repository later. Moving now would mean copying the art or publishing it as a library.

### Decision 10: Change lots, keep the roads

**Chosen.** About 60 lots can change. Roads, the railway and the walking network stay. A door belongs to a lot, and closes with it.

**Why.** The routes in `routes.ts` are the most delicate part of the wallpaper. Keeping them saves the work that makes people believable.

## 7. Risks

| Risk | What we do about it |
| --- | --- |
| The numbers are correct and boring | Prove the range of histories first, in text. Stop or rethink if that fails. |
| Moving the art breaks the wallpaper | Move files without changing them, in a pull request of its own. The [still pictures test](../../tests/desktop/still.test.mjs) and the wallpaper tests must pass unchanged. |
| Social issues become shallow or hurtful | Rules in the [content contract](contracts/content.md). The owner reads every text, and ideally someone who knows housing issues first-hand does too. |
| Stories repeat | Count repeats in automatic runs. The first version needs about 80 pieces. |
| The project never ends | Every milestone can be published alone, and the last ones can be dropped. |
| Phones struggle | Reuse the wallpaper’s way of dropping detail. Test on the owner’s devices. |

## 8. Still unknown

- Whether 60 changing lots look alive enough in this view. Milestone 1 answers it with ten.
- How long visitors really stay. There is no tracking, so only watching people try it can tell.
- How the page performs on real phones. Software drawing here says nothing about it.
