# Feature Specification: Project LM, a living city to watch

**Feature Branch**: `claude/amazing-hypatia-2u46jk`

**Created**: 2026-12-29, revised the same day after the owner’s answers

**Status**: Scope chosen by the owner. Details wait for review.

**Input**: User description: “Let’s separate the Makati city wallpaper and build it out as another portfolio. The idea is that it’s a city simulator: it has a life cycle, day and night, population growth or decline, weather, catastrophes, social issues, and story building.”

**Working title**: Project LM, short for *Lungsod ng Maharlika*, the City of the Maharlika

## In short

A desktop app holds a whole made-up city, modeled on Makati. It is already built and full of people. You are a spectator. You zoom from the skyline down to one street corner and see what is going on. Things happen at random, such as a stalled bus, a rally, a flood or a fire, and people react to them. You can also turn the dials yourself: rain, floods, traffic, dirty air, unrest, sickness, disasters and a zombie apocalypse. Over the years the city changes, and remembers.

## Clarifications

### Session 2026-12-29

- Q: What does the visitor do? → A: Only watch and configure. They set things like weather, flooding, disasters, traffic, congestion, pollution, rallies and an apocalypse. The city is already built and they add nothing to it. They zoom in, see random events and see how people react.
- Q: Where does it live? → A: As an app on the desktop of this portfolio. It moves to its own repository later if the portfolio can’t handle it or performance suffers.
- Q: Is it really Makati? → A: A made-up replica of Makati. It covers the other parts of the city too, not only the business district.

- Q: What is the apocalypse? → A: A modern one: zombies and outbreaks. The Bakunawa, the serpent of legend that swallows the moon, can be added too.
- Q: What is the project called? → A: Project LM, Lungsod ng Maharlika, for now.

## Still open

Neither one blocks the first milestone.

| # | Question | Used until then |
| --- | --- | --- |
| E1 | What are the ten districts called? | The plain names in the [data model](data-model.md#district) |
| E2 | Does the name stay when the city is published? | Yes. The owner may want to weigh that “Maharlika” also has [political associations](research.md#the-name). |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the city and look around (Priority: P1)

A visitor opens the app on the desktop. A whole city is already moving: towers, villages, an old town, a market, a river, a railway and dense neighborhoods. They zoom in on a corner and see people cross, vendors sell and jeepneys stop. Morning turns into night.

**Why this priority**: Everything else happens in this place. A city that is a pleasure to look around in is worth opening even before anything goes wrong.

**Independent Test**: Open the app, zoom from the whole city to one street in three districts, and watch a full day.

**Acceptance Scenarios**:

1. **Given** the desktop, **When** the visitor opens the city, **Then** it shows complete and moving, with nothing to build and no tutorial in the way.
2. **Given** the whole city in view, **When** the visitor zooms in, **Then** more detail appears step by step, down to single people with something to do.
3. **Given** any district, **When** the visitor looks closely, **Then** it has its own buildings, people and habits, and could not be mistaken for another.
4. **Given** a running city, **When** a day passes, **Then** light, traffic and people follow the hour.
5. **Given** the visitor minimizes the app, **When** they open it again, **Then** the city goes on from where it stopped.
6. **Given** a phone, **When** the app opens, **Then** it fills the screen, and a finger can move and zoom.

---

### User Story 2 - See things happen, and how people react (Priority: P1)

Something happens every now and then, and the visitor doesn’t know what comes next. A bus breaks down and drivers squeeze past. A rally fills the avenue: some join, some film, some look for another way home. The visitor selects a person and reads what they are doing and why.

**Why this priority**: The owner asked for it, and it is what sets this city apart from a wallpaper.

**Independent Test**: Leave the city alone for ten minutes at normal speed. Count the events, and check that people nearby behave differently from people elsewhere.

**Acceptance Scenarios**:

1. **Given** a new visit, **When** one minute has passed, **Then** at least one event has begun in view.
2. **Given** an event, **When** it starts, **Then** people near it notice first, and the news spreads outward.
3. **Given** the same event, **When** people react, **Then** they do different things for reasons such as age, work, distance, a warning or what happened last time.
4. **Given** a person on the street, **When** the visitor selects them, **Then** one or two plain sentences say who they are, what they are doing and why.
5. **Given** an event out of view, **When** it starts, **Then** a small note names it, and choosing the note moves the view there.
6. **Given** an event is over, **When** people calm down, **Then** they return to their day, and what was left behind is cleaned up by someone.

---

### User Story 3 - Turn the dials (Priority: P1)

A visitor sets the rain to a storm and traffic to gridlock, and watches the evening rush fall apart. Then they start a rally. Later they hand control back to the city.

**Why this priority**: It is the visitor’s only way to act, and the fastest way to see people react.

**Independent Test**: Change each setting from its lowest to its highest step and check that the street and the reactions change.

**Acceptance Scenarios**:

1. **Given** any setting, **When** the visitor changes it, **Then** the city begins to respond within ten seconds, and no reload is needed.
2. **Given** an event that can be started by hand, **When** the visitor starts it, **Then** it begins where it makes sense, and the view offers to go there.
3. **Given** settings that work against each other, such as clear weather and a flood, **When** both are chosen, **Then** the city shows both and explains it, for example with a high river.
4. **Given** changed settings, **When** the visitor chooses **Let the city decide**, **Then** all of them return to normal, and what already happened stays.
5. **Given** the visitor turns random events off, **When** time passes, **Then** nothing large happens unless they start it.

---

### User Story 4 - Live through disasters (Priority: P2)

The sky darkens and a warning goes out. Some leave early, some stay to guard their homes, and neighbors carry an old man upstairs. The water rises, stays and goes. Weeks later the marks are still on the walls.

**Why this priority**: These are the strongest scenes, and they need the reactions of User Story 2 first.

**Independent Test**: Start the same flood twice, with and without a warning, and compare what people do and what is lost.

**Acceptance Scenarios**:

1. **Given** a storm on its way, **When** the warning goes out, **Then** people prepare before it arrives, and not everyone does the same.
2. **Given** an earthquake, **When** it strikes, **Then** nobody was warned, people take cover, then gather outside and look for their families.
3. **Given** a disaster is over, **When** weeks pass, **Then** damage, repairs and empty homes stay visible until someone has dealt with them.
4. **Given** a district that flooded last year, **When** a new warning comes, **Then** more of its people leave early.
5. **Given** a sickness breaks out, **When** it spreads, **Then** the visitor can see where it goes and why, people stay home, wear masks or care for others, and it fades again.

---

### User Story 5 - See the city change over the years (Priority: P2)

At a faster speed, the visitor sees neighborhoods fill up, grow old or empty out. Rents push families away. A closed factory leaves dark windows. Anger about fares grows into a strike. They select the number of residents and read why it changed.

**Why this priority**: It gives events a past and a future, and covers the life cycle, the population and the social issues of the first idea.

**Independent Test**: Run ten years, pick any change in population, and check that its listed causes add up to it.

**Acceptance Scenarios**:

1. **Given** a district loses jobs, **When** years pass, **Then** people move away, windows go dark and buildings wear out.
2. **Given** a district draws people, **When** years pass, **Then** it gets crowded, rents rise, and empty buildings are used again.
3. **Given** a year has passed, **When** the visitor selects the population, **Then** births, deaths, arrivals and departures are listed with their reasons and add up.
4. **Given** a problem such as rent, fares or floods has lasted, **When** people have had enough, **Then** a rally or a strike grows out of it and names it.
5. **Given** any problem, **When** its causes are listed, **Then** they are conditions such as rent, distance or drains, and never the kind of people who live there.

---

### User Story 6 - Follow someone and read the story (Priority: P3)

A visitor follows a taho vendor for years. At any time they can open the chronicle, a short history of this city, and see how one thing led to the next.

**Why this priority**: It is what a visitor remembers, but it needs a city that already produces events worth telling.

**Independent Test**: Read the chronicles of three cities after 20 years. Someone who did not watch can retell what happened, and the three do not read alike.

**Acceptance Scenarios**:

1. **Given** a followed household, **When** something in the city touches it, **Then** its story mentions the event and its effect.
2. **Given** 20 years have passed, **When** the chronicle opens, **Then** it has chapters with a date, a cause and a consequence.
3. **Given** a quiet stretch, **When** nothing important happens, **Then** the story tells small everyday scenes, and invents no crisis.
4. **Given** a followed person dies or moves away, **When** the visitor returns to them, **Then** the story ends with respect, and a relative or neighbor can be followed next.

---

### User Story 7 - Come back and share (Priority: P3)

A visitor returns the next day to the same city. They send a link, and a friend starts from the same beginning.

**Why this priority**: It rewards a second visit, but one visit works without it.

**Independent Test**: Close and reopen the browser, and compare the date, the population and the chronicle.

**Acceptance Scenarios**:

1. **Given** a city with a history, **When** the visitor returns in the same browser, **Then** it goes on from where it stopped.
2. **Given** a shared link, **When** it opens elsewhere, **Then** the same city starts, and the same settings at the same moments give the same history.
3. **Given** a saved city, **When** a shared link opens, **Then** the app asks before replacing it.
4. **Given** a damaged save, **When** the app opens, **Then** it says so and offers a new city.

---

### User Story 8 - Watch the city face a zombie outbreak (Priority: P2)

The visitor starts the apocalypse. Somewhere, one person feels ill, and nobody thinks much of it. By evening a street has gone quiet and phones are ringing everywhere. Some lock their doors, some run for the bridge, some go back for a grandmother. Karaoke machines draw the turned away from a school. The visitor zooms from the red spots on the map to one lit window. In the end the city holds, finds a cure, or falls silent.

**Why this priority**: It is the ending the owner wants, and the strongest test of how people react. It builds on the sickness of User Story 4.

**Independent Test**: Start it in three cities and compare the endings. Then start it in one city with and without an early warning.

**Acceptance Scenarios**:

1. **Given** the visitor neither started nor allowed the apocalypse, **When** random events happen, **Then** it is never one of them.
2. **Given** it starts, **When** the first people fall ill, **Then** the city goes on as usual for a while, and the signs are there for those who look.
3. **Given** it spreads, **When** the visitor views the whole city, **Then** it is clear which districts are safe, struggling or lost, and how it traveled between them.
4. **Given** any person who is well, **When** the visitor selects them, **Then** their line says what they are trying to do and for whom.
5. **Given** the same start, **When** people were warned early, **Then** fewer of them turn.
6. **Given** it ends, **When** the visitor reads what happened, **Then** it says what decided the ending, and they can go on from there or go back to the day before.
7. **Given** the city falls, **When** time goes on, **Then** it stays quiet and overgrown until survivors and newcomers return.

### Edge Cases

- Several events meet, such as a rally during a storm. People deal with the more dangerous one first, and the rally breaks up.
- Every setting is at its highest step. The city stays readable and the app stays usable.
- The city is almost empty. It does not end. Homes stand empty, plants return, and low rents can draw new people.
- The app is minimized, closed or in a hidden tab, or the device sleeps. Time stops, and nothing is caught up later.
- The visitor uses the fastest speed. Day and night no longer alternate on screen, because quick changes of brightness are unpleasant and can be harmful. The picture keeps a steady light.
- A large event starts at a faster speed. Time slows to normal so that it is not missed, unless the visitor turned that off.
- Other events meet the zombie outbreak. A storm slows everyone, a fiesta spreads it, and a rally breaks up.
- 3D is missing or stops working. A simple map of the districts shows the same events and reactions, and the city keeps its state.
- Storage is full or blocked. The city runs, and a note says that it will not be kept.
- A link holds something other than a valid city number. The app ignores it and never shows its text.

## Requirements *(mandatory)*

### Functional Requirements

**An app on the desktop**

- **FR-001**: The city MUST be an app on the desktop, with a window that can be moved, resized, filled, minimized and closed like the others, and MUST fill the screen on a phone.
- **FR-002**: The desktop MUST start as fast as before. Nothing of the city may be downloaded until someone opens it.
- **FR-003**: Closing the app MUST stop all its work and free what it used. Minimizing it MUST pause it.
- **FR-004**: The wallpaper MUST keep its look. While the city is open, it MUST rest on its current picture, so the two don’t compete.
- **FR-005**: The city MUST be built so that it can move to its own page or repository without rewriting its rules.

**A finished city**

- **FR-006**: The city MUST start complete, with ten districts modeled on the different parts of Makati, under made-up names.
- **FR-007**: Visitors MUST NOT be able to place, remove or move anything. Buildings can only wear out, empty, get damaged and be repaired or used again, as a result of life in the city.
- **FR-008**: Visitors MUST be able to zoom without gaps from the whole city to single people, and to move across all of it.

**Events and reactions**

- **FR-009**: Events MUST happen at random, small ones often and large ones rarely. They MUST fit the place, the hour, the season and the state of the city.
- **FR-010**: Events MUST include traffic trouble, rallies and strikes, celebrations, accidents, weather, dirty air and disasters.
- **FR-011**: Every event MUST have stages: a build-up where one is possible, a start, a height, an end and an aftermath.
- **FR-012**: People MUST react. They can carry on, watch, film, take cover, go home, leave for a safer place, stay to guard their home, help, stock up, take another way, join in, object or clean up.
- **FR-013**: How many people do what MUST depend on their age and means, the place, the hour, the warning and earlier experience.
- **FR-014**: Helping and staying calm MUST be common and blind panic rare, in line with research on real disasters.
- **FR-015**: What the visitor sees on the street MUST match what the city says people are doing.
- **FR-016**: Selecting a person, a building, a district or an event MUST show who or what it is, what is going on and why.

**Settings**

- **FR-017**: Visitors MUST be able to set the weather, flooding, traffic, air pollution, crowds, unrest, sickness, and whether the city grows or shrinks. Each MUST have a step that leaves it to the city.
- **FR-018**: Visitors MUST be able to start any event at once, and to set how often random ones come, including never.
- **FR-019**: Visitors MUST be able to pause, choose between three speeds, set the length of a day, and hold one hour of the day.
- **FR-020**: One action MUST return everything to the city’s own course.
- **FR-021**: The effect of a setting MUST be named as a cause wherever it plays a part, as “your setting”.

**Years, population and social issues**

- **FR-022**: One day on screen MUST stand for one month, shown as its most telling day, so twelve days make a year with a dry, a hot and a wet season.
- **FR-023**: Residents MUST be counted by district, income and age. The number MUST change only through births, deaths, and people moving in, out or between districts.
- **FR-024**: People on the street MUST be a sample of the residents, so a district that ages or empties looks like it.
- **FR-025**: The city MUST know lasting problems with housing and eviction, commuting, jobs and pay, inequality, health and air, and development against heritage. They MUST be visible on the street, and MUST be able to cause events.
- **FR-026**: Every important change MUST be recorded with its date, place, size and causes.

**Disasters and the apocalypse**

- **FR-027**: The city MUST be able to have a typhoon, flood, earthquake, fire, ashfall, extreme heat, a blackout and an outbreak of sickness.
- **FR-028**: Damage MUST depend on the strength, on what is exposed and on how prepared it was, and MUST stay until it is repaired.
- **FR-029**: The apocalypse MUST be clearly fantastic, and MUST only come when the visitor starts it or allows it. The first one is a zombie outbreak. The Bakunawa can follow as a second.

**Stories**

- **FR-030**: Stories MUST be chosen from written pieces whose conditions match what really happened in this city.
- **FR-031**: Visitors MUST be able to follow at least one household, and to read a chronicle of the city.

**Care**

- **FR-032**: Text and banners MUST NOT name real people, officials, parties, movements or companies, or retell a real disaster or protest.
- **FR-033**: Rallies MUST be about problems in this city. The app takes no side, shows no violence, and gives both those who march and those who are stuck behind them their reasons.
- **FR-034**: Deaths MUST be told plainly and with respect. There are no scores or jokes for them, and no picture shows bodies.
- **FR-035**: A page called “How this city thinks” MUST list the assumptions, their sources and their limits, and say that the city is not a prediction.

**For every visitor**

- **FR-036**: Everything MUST work with a keyboard, touch and a mouse. The state of the city, its events and people’s reactions MUST also be available as text.
- **FR-037**: No part of the picture MUST flash more than three times a second, lightning and fast time included.
- **FR-038**: With reduced motion, the city MUST show still pictures that change with its events, and keep all its text.
- **FR-039**: The app MUST drop detail on slow devices, and MUST NOT change what happens in the city when it does.

**Keeping a city**

- **FR-040**: The city MUST be saved in the browser only, and visitors MUST be able to delete it or start a new one.
- **FR-041**: The same city number and the same settings at the same moments MUST give the same history in every supported browser.

**Outbreaks**

- **FR-042**: Sickness and the zombie outbreak MUST spread from person to person: within a district through crowds and homes, and between districts along the roads and trains that people use.
- **FR-043**: What people do MUST change how it spreads, such as staying home, closing a bridge, caring for the ill or gathering anyway.
- **FR-044**: The zombie outbreak MUST have more than one ending: contained, cured, or the city falls. The city MUST be able to recover from each.
- **FR-045**: Everyone who turns MUST stay a resident, with a home and family, until they are cured or lost. Losses MUST appear in the population with their cause.
- **FR-046**: The outbreak MUST NOT show blood, wounds, bodies, weapons used on people or sudden shocks. The turned are slow, gray-green and strange, and tension comes from what people do.
- **FR-047**: Every sickness MUST be made up. It MUST NOT come from a kind of people, their income, their origin or their food, or copy a real epidemic.

### Key Entities

- **City**: its number, date, settings, districts and history.
- **District**: a part of the city with homes, jobs, rent, roads, drains, air and a height above the river.
- **Building**: a finished building with a use, an age and a condition.
- **Resident group**: how many people of one age and income live in a district.
- **Setting**: something the visitor can hold at a step or leave to the city.
- **Event**: something that happens in a place, with stages, a strength and causes.
- **Reaction**: what share of the people touched by an event does what, and why.
- **Outbreak**: something that spreads, with who is well, ill, turned or recovered in each district.
- **Memory**: what a district has been through, which changes how it reacts next time.
- **Problem**: a lasting pressure in a district, such as high rent.
- **Household**: a small named family that can be followed. It stands for people who are already counted.
- **Record, story and chapter**: what happened with its causes, and the texts that tell it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a typical laptop and home connection, the city moves within five seconds of opening the app, and something happens in view within the first minute.
- **SC-002**: Someone who sees a silent recording of an event can tell what happened, and name two different reactions, in at least four of five cases.
- **SC-003**: For every event, at least four kinds of reaction are visible on the street, and their shares are within ten percentage points of what the city reports.
- **SC-004**: With a day’s warning, at least twice as many people leave a flooded district in time as without one.
- **SC-005**: Every setting changes something visible within ten seconds.
- **SC-006**: Of 100 cities left alone for 60 years, at least 30 both grow by a quarter and later lose a tenth of their peak, and no more than 5 end with fewer than a tenth of their first residents.
- **SC-007**: For every month in those runs, the listed causes add up exactly to the change in population.
- **SC-008**: On the owner’s laptop, the picture holds at least 30 images a second at every zoom step. On the owner’s phone and tablet, it holds at least 20. Other windows can still be dragged smoothly.
- **SC-009**: The desktop’s and the wallpaper’s own tests pass without changing what they expect, except for the count of apps.
- **SC-010**: The accessibility scan finds no violation, and one person can go through all user stories with only a keyboard.
- **SC-011**: Over 20 years, no story text repeats within one city, and three random cities share fewer than half of their chapters.
- **SC-012**: Of 100 zombie outbreaks that nobody interferes with, each of the three endings comes at least 15 times. With a day’s warning, the city falls at most half as often.
- **SC-013**: Someone who sees the whole city for ten seconds can point out the lost and the safe districts.

## Assumptions

- Visitors are mostly recruiters and developers who stay for a few minutes. The first minute matters most.
- Text is in English with common Filipino words, as on the rest of the site.
- Stories and lines are written ahead of time and reviewed by the owner. The app does not use AI while it runs.
- Numbers are inspired by public Philippine data where that helps, and otherwise chosen so that the city is worth watching.
- The city starts with about 40,000 residents. A person on the street stands for many.
- The view looks north, as on the wallpaper. Visitors can move and zoom but not turn the city around. That keeps the pixel look and halves the drawing work for buildings.
- The desktop’s reset also deletes the saved city, as it does for the other apps.

## Out of scope

- Building, zoning, budgets, laws or any choice made for the city
- Elections, political parties and real movements
- Playing together, accounts and a server
- Real maps, live weather and live news
- Violent crime, gore, and epidemics modeled after a real one
- Steering survivors or the turned
- Replacing the wallpaper
