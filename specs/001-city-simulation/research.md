# Research: Project LM, a living city to watch

Done on 29 December 2026 for [spec.md](spec.md), and extended the same day after the owner chose a city to watch, as a desktop app, covering all of a made-up Makati.

**How far to trust this.** The environment blocked most websites, so claims from the web rest on search excerpts, not on whole pages. Code repositories and their licenses were read directly. Measurements were made in this repository. Before a fact is shown to visitors, someone has to open its source. That matters most for the [local facts](#6-local-facts).

## 1. What we already have

The wallpaper is about 10,000 lines in `apps/web/src/desktop/wallpaper/`. It is a good stage for one corner of the city, and not a simulation.

| It has | It lacks |
| --- | --- |
| Hours, sky, sun, lamps and lit windows | Months, seasons and years |
| Rain, puddles and a flood with a story of its own | Warnings, wind, heat, drought and damage |
| Traffic, trains, and people who walk between real doors | Residents. A walker is a role that disappears at the door. |
| Five city events and four small encounters | Causes. Events come from a shuffled list. |
| Buildings, a village and a settlement in fixed places | The rest of the city, and wear and loss |
| The same plan of days for the same seed | Memory between visits |
| One fixed view that drifts a little | Moving and zooming |
| Umbrellas in the rain and people who wade | Reactions to anything else |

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

- **The numbers are nearly free. The picture is the cost.** Listing today’s fixed corner takes about 1 ms. Ten districts have to be listed in parts, and only the part in view can have people.
- **`chance()` uses `Math.sin`.** That is fine for a wallpaper. A shared city would drift apart between browsers (see [decision 5](#decision-5-exact-and-repeatable-numbers)).
- **Places are fixed numbers in many files.** Roads, doors and walking routes belong to one corner. The city needs its own map, and can reuse the shapes, people, vehicles, sky, water and colors. The [catalog](../../apps/web/src/workshop/city-stage.ts) already draws these outside the wallpaper.

The [roadmap](../../docs/portfolio-os/ROADMAP.md) has kept a place for this. E02 in [#16](https://github.com/essarebano/essarebano.github.io/issues/16) waited for the owner to choose a concept for an interactive simulation. This is it.

## 2. Similar projects

| Project | What it shows us | License |
| --- | --- | --- |
| [Micropolis](https://github.com/SimHacker/MicropolisCore), the open version of SimCity from 1989 | The classic loop of zones, demand and disasters, now in the browser | The engine is GPL v3 with extra terms, and the name is a trademark |
| [micropolisJS](https://github.com/graememcc/micropolisJS) | The same in JavaScript | GPL v3 with extra terms |
| [IsoCity](https://github.com/amilich/isometric-city) | A polished builder made with Next.js and a canvas | MIT |
| [CitySim.js](https://github.com/dgreenheck/simcity-threejs-clone) | A builder made with three.js. Its README says it has no mobile support. | MIT |
| [Cities: Skylines](https://www.gamesradar.com/cities-skylines-2-removes-the-agent-limit-finally-letting-city-builder-fans-utterly-melt-their-machines) | Follows single citizens, up to a hard limit of 65,536 in the first game | Closed |
| [WorldBox](https://store.steampowered.com/app/1206560/WorldBox__God_Simulator/) | The closest relative: a pixel world where the player [mostly observes](https://en.wikipedia.org/wiki/WorldBox), sets off disasters and watches what follows | Closed |
| [RimWorld](https://gamedeveloper.com/design/how-i-rimworld-i-fleshes-out-the-i-dwarf-fortress-i-formula) | A “storyteller” picks events to keep a rising and falling tension, and eases off when players struggle | Closed |

Browser city builders are common, so another one would not stand out. WorldBox shows that watching and meddling is fun without building. None of these is a recognizable Philippine city, seen from close enough to ask one person what they are doing and why. That is the gap to aim for.

No code or art from these projects will be used. Copying from Micropolis would also bring its GPL terms into an MIT codebase.

## 3. Lessons from city games

**Rules carry opinions.** SimCity’s designer [drew on](https://www.bunkhistory.org/resources/3770) Jay Forrester’s *Urban Dynamics* (1969). A [1994 article](https://prospect.org/1994/04/01/seductions-sim-policy-simulation-game/) says that model had no empirical basis and no geography, and reports a player’s complaint about SimCity’s hidden bias against mixed-use streets. Policymakers read the model as an argument [against low-income housing programs](https://www.inkl.com/news/what-s-the-best-way-to-halt-the-march-of-urban-decay-playing-simcity). How much of it ended up in SimCity is not clear. Our city will have opinions too, so it shows them.

**Poverty is easily drawn as a nuisance.** In SimCity (2013), homeless people were yellow figures who [lowered happiness and land value](https://www.businessinsider.in/this-guy-wrote-a-600-page-book-about-homelessness-in-simcity/amp_articleshow/45901918.cms). Players filled forums with ways to get rid of them, which an artist collected in a 600-page book. A model that counts poor residents as a cost teaches that lesson. Ours counts rent, distance and drains as the problem.

**Disasters need care.** One review found that games such as SimCity can [teach people about hazards and preparation](https://www.preventionweb.net/publication/stop-disasters-20-video-games-tools-disaster-risk-reduction). A piece on serious stories warns that showing a tragedy and then [playing on as if nothing happened](https://gamedeveloper.com/game-platforms/the-unavoidable-conflict-of-serious-storytelling-in-video-games) feels tasteless. So damage stays, recovery is the longer part of the story, and catastrophes earn no points.

## 4. Lessons about stories

**Players write half of it.** RimWorld’s designer says such games work through [apophenia](https://gdt.stanford.edu/how-do-you-create-apophenia/), our habit of seeing intent where there is none. The game shows clear events and leaves the feelings to the player. So simulate only what a visitor can notice and retell.

**Something has to choose.** James Ryan’s [dissertation](https://escholarship.org/content/qt1340j5h2/qt1340j5h2.pdf) is about stories that emerge from simulations. [One summary](https://emshort.blog/2019/05/28/curating-simulated-storyworlds-james-ryan-ch-6f/) of its argument is that good ones differ from bad ones by whether someone cares enough to select and retell them. He calls the search for good sequences story sifting.

**Small written pieces travel well.** A [storylet](https://emshort.blog/tag/storylets/) is a short piece of text with conditions for when it fits and effects on the world. The program can pick the [most fitting one](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/) at each moment.

Our stories combine the three: a record of real causes, written pieces that match it, and a chronicle that selects.

## 5. How people really react

This matters most, because it is what the visitor watches.

**Mass panic is mostly a myth.** Decades of studies found that [panic is rare in disasters](https://udspace.udel.edu/bitstream/handle/19716/308/PP%20283.pdf?sequence=1), and so is passively waiting for help. A paper on [disaster myths](https://www.csap.cam.ac.uk/media/uploads/files/1/10.1111-jasp.12176-disaster-myths-as-published-early-view.pdf) adds that the picture of a mad crowd has been used to justify harsh policing. So our people look around, ask, look for their families, help and queue. Few freeze or run blindly.

**Fear still matters.** A study of [evacuations at an airport](https://www.cs.huji.ac.il/~jeff/aamas11/papers/D3_G57.pdf) notes that fear is real even where panic is disputed. In our city it changes how far and how fast people move, which is our own simplification.

**Simulating crowds is well understood.** The classic method treats [people as particles](https://arxiv.org/pdf/2507.20117.pdf) that are drawn to a goal and pushed away by others. The wallpaper already does a simple form of it, with real doors and routes. What is new is choosing the goal.

**Rallies and strikes are part of city life.** Jeepney drivers held [transport strikes in several recent years](https://en.wikipedia.org/wiki/2023%E2%80%932024_transport_strikes_in_the_Philippines), over plans to phase out old jeepneys and [over fuel prices](https://www.khaleejtimes.com/world/asia/philippines-nationwide-transport-strike-against-soaring-fuel-costs). The city borrows the shape, such as empty stops, free rides and people walking, and not the real groups.

**A game has already shown it.** In 2005 a mistake in World of Warcraft let a [contagious curse](https://www.euronews.com/2026/11/18/world-of-warcrafts-virtual-corrupted-blood-pandemic-became-a-model-for-real-epidemics) escape into its cities. Researchers studied it afterward for what it says about real epidemics. Some players [carried it into crowded places on purpose](https://www.wikiwand.com/en/articles/Corrupted_Blood). A model with only sensible people would miss that, so a few of ours deny it, gather anyway or hide that they are ill.

**Zombies have been calculated.** A 2009 paper, [When Zombies Attack!](https://www.math.upenn.edu/~ted/210S20/CourseNotes/Zombies.pdf), changes a standard model of epidemics. Quarantine or a cure only delayed the end, and only fast, repeated action saved people. A [later study](https://arxiv.org/pdf/2207.12195) found programming errors in it and calls the outcome disastrous but not inevitable. We take the shape of the model and tune it so that the ending is open. Our people also don’t win by force.

**Zombies can teach a little.** The American health agency CDC used them in 2011 to [talk about being prepared](https://stacks.cdc.gov/view/cdc/48559). It drew millions of readers, but in one [small study](https://www.natcom.org/publications-library/zombies-attract-viewers-do-they-prompt-behavior-change-emergency-preparedness/) those who read the funny version planned to prepare less. So the city makes no claim to teach anything.

**Another end of the world already has a story here.** The [Bakunawa](https://en.wikipedia.org/wiki/Bakunawa) is a serpent from Visayan and Bicolano legend that swallows the moon. People are said to have made noise to make it let go. It would be a second apocalypse whose ending depends on ordinary people reacting together. Folklorist Damiana Eugenio’s collections are named as a source and have to be read before writing.

## 6. Local facts

These inspire the model and are never shown as facts about this made-up city.

| Topic | Fact | Use |
| --- | --- | --- |
| Shape of the city | Makati’s old center, [Poblacion](https://en.wikipedia.org/wiki/Poblacion,_Makati), lies by the Pasig River and holds the city hall. [Guadalupe Nuevo](https://en.wikipedia.org/wiki/Guadalupe_Nuevo) sits between EDSA and the river. The business district and villages lie south of them. | The layout of the ten districts. The western and southern parts still need a map check. |
| A city can shrink on paper | Makati counted 629,616 people in 2020. Ten barangays then moved to Taguig after a court ruling, and the count for the same year became 292,743. The 2024 count is [309,770](https://www.citypopulation.de/en/philippines/luzon/admin/n_c_r_4th_district/137602__makati). | The Rows are inspired by such places. The city tells nothing about the dispute. |
| Fewer births | The 2025 national survey found [1.7 children per woman](https://psa.gov.ph/content/fertility-steadily-declines-results-key-indicators-2025-national-demographic-and-health), and press reports give [1.4 for the capital region](https://www.gmanetwork.com/news/topstories/nation/989057/philippines-fertility-rates-decline-psa/story/). Holding a population steady takes about 2.1. | Without newcomers, the city slowly shrinks and ages. |
| Seasons | Metro Manila has a [Type I climate](https://pidswebs.pids.gov.ph/CDN/PUBLICATIONS/pidseid0502.pdf), dry from November to April and wet for the rest of the year. | The weather year |
| Wind signals | Since 2022 they start at [39, 62, 89, 118 and 185 km/h](https://bagong.pagasa.dost.gov.ph/index.php/press-release/108). | Typhoon strength |
| Rain colors | [Yellow from 7.5 mm, orange from 15 mm and red over 30 mm an hour](https://newsinfo.inquirer.net/654913/pagasas-color-coded-warnings/amp) | Rain and flood strength |
| Heat | Danger starts at a [heat index of 42 °C](https://mb.com.ph/2026/03/24/feeling-the-heat-heres-what-the-heat-index-means), and extreme danger at 52 °C. | The hot season |
| Floods | In September 2009, one station in Quezon City measured [455 mm of rain in 24 hours](https://dil.bosai.go.jp/disaster/2009philippine/10-1e.html). | The size of a rare storm |
| Earthquakes | The West Valley Fault crosses several cities, Makati included. A 2004 study of a magnitude 7.2 quake expected [170,000 collapsed houses](https://newsinfo.inquirer.net/709030/the-big-one-could-kill-34000), and fires after it. | Damage by building age, and fire as a follow-up |
| Air | The official [index for fine dust](https://enviliance.com/regions/southeast-asia/ph/report_4059) calls up to 25 good and up to 35 fair. On New Year’s Day 2024, Makati reached [“acutely unhealthy”](https://newsinfo.inquirer.net/1882588/post-revelry-air-quality-unhealthy-in-metro-manila-areas-denr/amp) after the fireworks. The higher limits still have to be looked up. | The steps of the Air setting, and one night a year |
| Relocation | Studies find that families moved far away gain [shelter but lose income and access](https://opinion.inquirer.net/123065/why-in-city-resettlement-is-best). In Bulacan, many [still looked for work in Manila](https://newsinfo.inquirer.net/876700/little-comfort-for-settlers-in-farmlands-converted-into-relocation-sites). | What happens to families who are moved |
| Traffic | A 2018 study put its cost at [₱3.5 billion a day](https://newsinfo.inquirer.net/970553/jica-traffic-congestion-now-costs-p3-5-billion-a-day-metro-manila-traffic-jica-cost-of-traffic) in Metro Manila. | Travel time as a cost to families |

### The name

*Lungsod* means city. The *maharlika* were a [class of free warriors](https://en.wikipedia.org/wiki/Maharlika) among the Tagalog before Spanish rule, and the word is now often understood as nobility.

It is also a political word. President Ferdinand Marcos Sr. claimed to have led a wartime guerrilla unit of that name, which is disputed. The [state investment fund](https://asiatimes.com/2022/12/investment-fund-controversy-roils-marcos-jr-regime/) that his son signed into law in 2023 bears it too. Some Filipino visitors may read the title as a statement, in an app that promises to take no side. “Project LM” avoids this, which is one reason to use it as the title. The search found no other product called exactly that.

## 7. Decisions

### Decision 1: Watch and set, instead of building

**Chosen by the owner.** The city is finished and runs by itself. The visitor watches, zooms, asks why, and holds conditions or starts events.

**Consequence.** There is no goal and no score, so what happens must be worth watching. Reactions become the heart of the project and move to the front.

### Decision 2: Count groups, show samples, name a few

**Chosen.** Three levels. Whole-number groups hold every resident by district, income and age. The people on screen are a sample of them. About 40 households have names and stories.

**Why.** Groups are exact, cheap and easy to test. The screen can hold a few hundred people, and a visitor can care about a handful. Following every person is what limits larger games, and visitors could not see the difference here.

### Decision 3: Decide reactions in the model, act them out in the picture

**Chosen.** For each event, the model works out what share of each group does what. The picture gives each visible person one of these actions.

**Why.** What you see then matches what the city reports, on a fast laptop and a slow phone alike. It can be tested without a picture. A person can explain themselves, because the reason is known.

**Also considered.** Letting every figure decide for itself gives more surprises. But the result would depend on who happens to be on screen, and the city could no longer be repeated.

### Decision 4: Half hours for events, months for the years

**Chosen.** The model moves in half hours, and counts residents once a shown day. One shown day stands for one month.

| Speed | One shown day | One year | On screen |
| --- | --- | --- | --- |
| Live | 5 minutes, or 2 to 20 | 1 hour | Everything moves as on the wallpaper. Half an hour of the city takes about 6 seconds. |
| Quick | 30 seconds | 6 minutes | The day passes quickly, and people keep a normal pace |
| Years | none | 30 seconds | Steady light, seasons, and districts that fill, empty and wear |

**Why.** A flood or a rally needs minutes, and a shrinking population needs years. A real day-by-day year at five minutes a day would take 30 hours. Day and night at the fastest speed would alternate every 2.5 seconds. That is slower than the [three flashes a second](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) that can cause seizures, but it is tiring to watch, and lightning would come on top.

### Decision 5: Exact and repeatable numbers

**Chosen.** Whole people, a random number generator made of integer steps, a separate stream for each system, and only `+ − × ÷` and tables in the model.

**Why.** JavaScript engines [can disagree about `Math.sin`](https://rapier.rs/docs/user_guides/javascript/determinism) and similar functions, while basic arithmetic is [reliable in practice](https://arxiv.org/pdf/1705.09704). Whole people let the causes add up exactly. Separate streams mean that a new kind of event does not change the weather.

### Decision 6: No worker

**Chosen.** The model runs in the app itself.

**Why.** A month of population takes about a microsecond in the throwaway model, and events add a few hundred small sums each half hour. The [security rules](../../docs/portfolio-os/SECURITY.md) allow workers only for proven heavy work. This also avoids shared memory, which needs [response headers that GitHub Pages does not offer](https://github.com/orgs/community/discussions/13309).

### Decision 7: Loops that can grow and shrink a city

**Chosen.** Tune at least four loops on purpose, and prove their range with a hundred runs before drawing them.

- **Boom**: jobs bring people, people bring shops, shops bring jobs.
- **Squeeze**: growth raises rents, rents push families out, and workers become scarce.
- **Neglect**: people and shops leave, services wear down, damage stays longer, and more leave.
- **Renewal**: low rents bring newcomers and small shops, and empty buildings are used again.

**Why.** The throwaway model only wandered. Four cities that started with 18,000 people stayed between 14,600 and 22,700 for a century, without a clear rise or fall. That would be dull to watch.

### Decision 8: Every change carries its causes

**Chosen.** Each step writes records with a size and causes. The numbers, the lines of people and the chronicle all read the same records. A setting is named as a cause.

**Why.** One source for the numbers and the stories means that they can’t disagree. A test can check that the causes add up.

### Decision 9: Random, within reason

**Chosen.** The place, hour, season and state of the city decide what is possible. Chance picks among those, and a pacing rule leaves rest after a large event and favors what has not been seen.

**Why.** Pure chance gives long gaps and pile-ups. A director that forces drama would make the reasons untrue.

### Decision 10: A desktop app that can move out

**Chosen by the owner.** The city is an app in `apps/web`. The model is a package of its own from the start, and the app may use only a short list of the wallpaper’s drawing files.

**Why.** This is the smallest step. If the city moves later, the model goes as it is and the listed files become a second package. [plan.md](plan.md#when-to-move-out) says when.

**What moving can and can’t fix.** The city runs on the visitor’s device, so a new repository does not make it faster by itself. A page of its own does help, because the desktop, its windows and the wallpaper no longer run beside it. A new repository helps with long checks, big downloads in Git and releases that wait for each other.

### Decision 11: Let the wallpaper rest

**Chosen.** While the city is open and visible, the wallpaper keeps its current picture. It already does so under a full-size window.

**Why.** Two live 3D pictures would compete for one graphics card. Browsers also allow only [about 8 to 16 of them](https://threejs.org/manual/en/multiple-scenes.html) on a page, so the app must release its own when it closes.

### Decision 12: A zombie outbreak as the apocalypse

**Chosen by the owner.** The city faces a modern zombie outbreak, and ordinary outbreaks of sickness. The Bakunawa may follow as a second apocalypse.

**How.** One set of rules spreads both, district by district, in whole people. The ordinary sickness is built first, as one of the disasters. The zombies then add the turned, noise, the cure and the endings.

**Why.** It fits a city about reactions better than any other disaster, because what people do decides how it spreads. One shared model also costs less than two.

**Also considered.** Letting each figure on screen infect the next looks more direct. But only the part in view has figures, so the outcome would depend on where the visitor looks.

## 8. Risks

| Risk | What we do about it |
| --- | --- |
| Watching gets boring after two minutes | Prove in text that events and reactions differ, then try the first picture on people. Something starts in view within a minute. |
| Ten districts are too much to draw by hand | Build them from shared parts with one landmark each. Finish three first, and keep the others simple until those work. |
| The city is too heavy for the desktop | Test with the full number of shapes in Milestone 1, before the details. Rest the wallpaper. Know [when to move out](plan.md#when-to-move-out). |
| People’s reactions look random | One clear action and pose for each, shown first in small scenes in the catalog. Test with a silent recording (SC-002). |
| Rallies, evictions or disasters hurt or take sides | Rules in the [content contract](contracts/content.md). The owner reads every text, and ideally someone who knows housing issues first-hand does too. |
| The outbreak reminds people of a real epidemic, or frightens someone | It never comes uninvited, shows no gore, and follows its own [rules](contracts/content.md#the-zombie-outbreak). The owner reads every line. |
| The outbreak always ends the same way | Tune it over a hundred runs until each ending is common enough (SC-012), before drawing it |
| The numbers are correct and dull | A hundred runs before the years get a picture |
| The project never ends | Every milestone from the second on can be published alone, and the last ones can be dropped. |

## 9. Still unknown

- How many shapes the owner’s phone and tablet can take. Software drawing here says nothing about it.
- Whether people can be recognized and selected on a small screen.
- How long visitors really stay. There is no tracking, so only watching people try it can tell.
- What the west and south of Makati should contribute, beyond general knowledge. A local eye is best.
