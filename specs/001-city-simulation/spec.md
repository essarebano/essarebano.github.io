# Feature Specification: A living city simulation

**Feature Branch**: `claude/amazing-hypatia-2u46jk`

**Created**: 2026-12-29

**Status**: Draft, waiting for the owner’s review

**Input**: User description: “Let’s separate the Makati city wallpaper and build it out as another portfolio. The idea is that it’s a city simulator: it has a life cycle, day and night, population growth or decline, weather, catastrophes, social issues, and story building.”

**Working title**: Lungsod, Filipino for “city”

## In short

The wallpaper shows a city where nothing lasts. Every visit starts over, towers never rise and nobody grows old. This project takes the same look and gives it a memory. A visitor watches a small Philippine city live through years, sees why it grows or empties, makes a few hard choices for it, and leaves with a story that only happened in their city.

It is a separate piece of the portfolio with its own address. The desktop keeps its wallpaper.

## Open decisions

The spec uses the recommended answer for each, so it can be read as a whole. The owner can change any of them before tasks are written.

| # | Question | Recommended, and used here | Other answers | What changes |
| --- | --- | --- | --- | --- |
| D1 | What does the visitor do? | Watch, and answer a few big choices a year | Only watch. Or place every road and building, as in SimCity. | Only watching drops User Story 4. Building everything needs a new map, new tools and roughly a second project. |
| D2 | Where does it live? | Its own page on this site, `/city/`, listed under Projects | A new repository. Or a window on the desktop. | A new repository needs its own checks and releases, and a second copy of the art. A window is small and shares its speed with the desktop. |
| D3 | Is it really Makati? | A made-up city that looks like Makati | Makati by name | With the real name, floods, evictions and bad decisions would be about real neighborhoods and officials, and would need fact-checking. |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Watch a city live through years (Priority: P1)

A visitor opens the page and sees the city already moving. The sun crosses, rain comes and goes with the seasons, and the year counts up. Over the years, empty lots become building sites and then towers, old buildings wear out, and the number of residents rises or falls. The visitor can pause, speed up and look around.

**Why this priority**: This is the idea itself. Without change over years, it is still a wallpaper.

**Independent Test**: Open the page, let ten years pass, and compare the first and last picture and population. It is worth showing with nothing else built.

**Acceptance Scenarios**:

1. **Given** a first visit, **When** the page opens, **Then** the city is moving, the date and population are visible, and no form or tutorial blocks the view.
2. **Given** a running city, **When** a full day passes, **Then** light, traffic and people follow the hour as they do on the wallpaper.
3. **Given** a district with more jobs than homes, **When** years pass, **Then** people move in, crowding rises and new homes appear on free lots.
4. **Given** a district that lost its jobs, **When** years pass, **Then** people move away, windows go dark and some buildings are left empty.
5. **Given** any speed, **When** the visitor pauses, **Then** everything stops at once and can still be explored.
6. **Given** reduced motion, **When** the page opens, **Then** the city shows as still pictures that change with the date, and every number stays available.

---

### User Story 2 - Ask the city why (Priority: P2)

A visitor sees the population fall and wants to know why. They select the number, or a district, and get the reasons in plain words with their size, such as “120 people left the Riverside this year, mostly because of the flood”.

**Why this priority**: Older city games were criticized because players could not see the opinions inside the rules. Showing them makes this honest, and shows visitors how the project was built.

**Independent Test**: Pick any change in a number and check that its listed causes add up to it.

**Acceptance Scenarios**:

1. **Given** a year has passed, **When** the visitor selects the population, **Then** births, deaths, arrivals and departures are listed and add up to the change.
2. **Given** a district is selected, **When** its details open, **Then** its residents, homes, jobs and strongest pressures are listed, each with its causes.
3. **Given** a visitor who doubts a rule, **When** they open “How this city thinks”, **Then** they can read each assumption, whether it comes from a source or is made up, and what it leaves out.

---

### User Story 3 - Live through weather and catastrophes (Priority: P2)

The dry season turns hot and water runs low. In the wet season, a typhoon warning goes up. The visitor sees people prepare, the storm arrive, the low streets flood, and the city clean up. What was lost and how fast it returns depends on what the city was like before.

**Why this priority**: The existing rain and flood are the wallpaper’s best scenes. Here they get causes and consequences.

**Independent Test**: Run the same storm on a well-prepared city and a neglected one, and compare the damage and the years to recover.

**Acceptance Scenarios**:

1. **Given** the wet season, **When** a typhoon approaches, **Then** a warning appears before it arrives, and the streets show people preparing.
2. **Given** the same storm, **When** one city maintained its drains and the other did not, **Then** the second floods deeper and more people lose their homes.
3. **Given** an earthquake, **When** it strikes, **Then** no warning comes first, older buildings are hit harder, and a fire can follow.
4. **Given** a catastrophe is over, **When** months pass, **Then** repairs, empty lots and people who moved away stay visible, and nothing resets by itself.
5. **Given** a catastrophe has just hit, **When** the city is still recovering, **Then** no other large one starts for a while, unless the first one caused it.

---

### User Story 4 - Face a social issue (Priority: P2)

A developer wants the land where a settlement stands. The visitor hears from the people involved, then chooses between housing on the same land, moving families far away, or waiting. Each choice helps some people and costs others, and its effects come back years later.

**Why this priority**: This makes it about people rather than only buildings. It also carries the most risk of being shallow or unkind, so it follows once cause and effect work.

**Independent Test**: Take each answer to one issue from the same starting point and compare the city after ten years.

**Acceptance Scenarios**:

1. **Given** a pressure stays high, **When** it reaches its limit, **Then** a choice appears that names who gains, who pays and what is uncertain.
2. **Given** an open choice, **When** the visitor ignores it, **Then** the city goes on, and waiting counts as an answer with its own result.
3. **Given** families were moved far away, **When** years pass, **Then** jobs are lost, some families return, and the reasons say so.
4. **Given** any issue, **When** its causes are listed, **Then** they are conditions such as rent, distance or drainage, and never the kind of people who live there.

---

### User Story 5 - Follow the people and read the story (Priority: P3)

A visitor notices a taho vendor and follows her. Over the years she opens a stall, loses it in a flood and sends a daughter to college. At any time, the visitor can open the chronicle, a short history of this city, and see how one event led to the next.

**Why this priority**: The story is what a visitor remembers and shares, but it needs a city that already produces events worth telling.

**Independent Test**: Read the chronicle of three cities after 20 years. A reader who did not watch can retell what happened, and the three do not read alike.

**Acceptance Scenarios**:

1. **Given** a household is being followed, **When** a city event touches it, **Then** its story mentions that event and its effect.
2. **Given** 20 years have passed, **When** the chronicle opens, **Then** it holds chapters with a date, a cause and a consequence, and each links to its moment.
3. **Given** a quiet stretch, **When** nothing important happens, **Then** small everyday scenes appear, and no crisis is invented to fill it.
4. **Given** a followed resident dies or moves away, **When** the visitor returns to them, **Then** the story ends with respect, and a relative or neighbor can be followed next.

---

### User Story 6 - Come back and share (Priority: P3)

A visitor closes the page and returns the next day to the same city. They copy a link, and a friend starts from the same beginning and gets a different history through different choices.

**Why this priority**: It rewards a second visit, but one visit already works without it.

**Independent Test**: Save, reload and compare the date, population and chronicle. Open the shared link in another browser and compare the first year.

**Acceptance Scenarios**:

1. **Given** a city with a history, **When** the visitor returns in the same browser, **Then** it continues from where it stopped, and no time passed while they were away.
2. **Given** a shared link, **When** it opens elsewhere, **Then** the same city starts, and the same choices give the same history.
3. **Given** a saved city exists, **When** a shared link opens, **Then** the visitor is asked before the saved one is replaced.
4. **Given** a damaged save, **When** the page opens, **Then** it says so and offers a new city.

### Edge Cases

- The city loses almost everyone. It does not end. Buildings stand empty, plants return, and cheap homes can draw new people.
- The city is full. Growth slows through crowding and cost, not through a hidden limit.
- The page is hidden or the device sleeps. Time stops and continues from there, without catching up.
- The visitor uses the fastest speed. Day and night no longer alternate on screen, because quick changes of brightness are unpleasant and can be harmful. The picture keeps a steady light and shows seasons instead.
- A choice is open at the fastest speed. Time slows down so that it is not missed.
- 3D stops working while the city runs. The flat picture takes over and the city keeps its state.
- Storage is full or blocked. The city runs, and a note says that it will not be kept.
- A link holds something other than a valid city number. The page ignores it and never shows its text.

## Requirements *(mandatory)*

### Functional Requirements

**A separate piece**

- **FR-001**: The city MUST have its own page and address, and MUST work without opening the desktop.
- **FR-002**: The desktop wallpaper MUST look and behave as before, and MUST NOT download anything from the simulation.
- **FR-003**: The portfolio MUST link to the city from Projects, and the city MUST link back.

**Time and life cycle**

- **FR-004**: One day on screen MUST stand for one month, shown as its most telling day. Twelve days on screen make a year with a dry, a hot and a wet season.
- **FR-005**: Visitors MUST be able to pause, choose between three speeds, and move on to the next important event.
- **FR-006**: Each lot MUST go through stages: empty, under construction, in use, worn, left empty, damaged and cleared. Each change MUST have a cause in the city.
- **FR-007**: The city as a whole MUST be described by a stage, such as growing, booming, strained, declining or renewing. It is worked out from the numbers and is never set directly.

**Population**

- **FR-008**: Residents MUST be counted by district, income group and age group. The number MUST change only through births, deaths, and people moving in, out or between districts.
- **FR-009**: Jobs, homes, rent, safety, health and travel time MUST influence who moves and where.
- **FR-010**: People on the street MUST be a sample of the residents, so an aging or emptying district looks like one.

**Weather and catastrophes**

- **FR-011**: Weather MUST follow the Philippine seasons, and warnings MUST use the ideas of the local system, such as wind signals and rain colors.
- **FR-012**: The city MUST be able to have a typhoon, flood, earthquake, fire, extreme heat with a water shortage, and an outbreak of disease.
- **FR-013**: Damage MUST depend on the hazard, on who and what is exposed, and on how prepared the place is.
- **FR-014**: Catastrophes MUST leave lasting marks and a recovery that can be followed.

**Social issues and choices**

- **FR-015**: The city MUST model housing and eviction, commuting, jobs and pay, inequality, health, and development against heritage. People leaving to work abroad MUST be part of jobs and family life.
- **FR-016**: Each issue MUST have at least two causes and at least two responses, and no response may be free of cost.
- **FR-017**: At most one new choice MUST be open at a time, and about two to four MUST come up in a year at the most.
- **FR-018**: Visitors MUST be able to let the city decide by itself, and still see what it chose and why.

**Causes and stories**

- **FR-019**: Every important change MUST be recorded with its date, place, size and causes.
- **FR-020**: Stories MUST be chosen from written pieces whose conditions match what really happened in this city.
- **FR-021**: A pacing rule MAY choose between events that are possible at that moment. It MUST NOT cause what the city’s state does not support.
- **FR-022**: Visitors MUST be able to follow at least one household and read its story.
- **FR-023**: The chronicle MUST summarize the city’s history, and MUST be readable as plain text without the picture.

**Care**

- **FR-024**: Text MUST NOT name real people, officials, parties or companies, or retell a real disaster.
- **FR-025**: Deaths MUST be told plainly and with respect. There are no scores, rewards or jokes for them, and no picture shows bodies.
- **FR-026**: “How this city thinks” MUST list the assumptions, their sources and their limits, and say that the city is not a prediction.

**For every visitor**

- **FR-027**: Everything MUST work with a keyboard, touch and a mouse. The state of the city, its choices and its events MUST be available as text.
- **FR-028**: No part of the picture MUST flash more than three times a second, lightning and fast time included.
- **FR-029**: The page MUST adapt to slow devices by dropping detail first, and MUST NOT change the result of the simulation when it does.

**Keeping a city**

- **FR-030**: The city MUST be saved in the browser only, and visitors MUST be able to delete it or start a new one.
- **FR-031**: The same city number and the same choices MUST give the same history in every supported browser.

### Key Entities

- **City**: its number, date, stage, budget, open choice and history.
- **District**: a neighborhood with homes, jobs, rent, safety, drainage and height above the water. The city has six.
- **Lot**: a piece of land with a building, its age, its condition and its stage.
- **Resident group**: how many people of one age and income live in a district.
- **Household**: a small named family that can be followed. It stands for people who are already counted.
- **Weather**: the season, today’s rain, wind and heat, and any warning.
- **Hazard**: a catastrophe with its strength, the places it hits, its stages and its damage.
- **Issue**: a lasting pressure in a district, with its causes.
- **Choice**: a question that an issue or hazard raises, with answers and their effects.
- **Record**: something that happened, with its causes.
- **Story and chapter**: written text that is tied to records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor sees the city move within three seconds on a typical laptop and home connection, and sees something change the city within the first minute.
- **SC-002**: Of 100 different cities left alone for 60 years, at least 30 both grow by a quarter and later lose a tenth of their peak, and no more than 5 end with fewer than a tenth of their first residents.
- **SC-003**: For every month in those runs, the listed causes add up exactly to the change in population.
- **SC-004**: The same storm costs a neglected city at least twice as many homes as a prepared one.
- **SC-005**: For every choice, the city differs visibly ten years later depending on the answer, and no answer is best on every measure.
- **SC-006**: In a trial with five people, at least four can explain one reason why their city grew or shrank after ten minutes, and can retell one event.
- **SC-007**: Over 20 years, no story text repeats within one city, and three random cities share fewer than half of their chapters.
- **SC-008**: The accessibility scan finds no violation, and a person can finish User Stories 1 to 6 with only a keyboard.
- **SC-009**: Motion stays smooth on the owner’s laptop, tablet and phone, or detail drops until it does.
- **SC-010**: The wallpaper’s own tests pass without changing what they expect.

## Assumptions

- Visitors are mostly recruiters and developers who stay for a few minutes, and some curious people who stay longer. The first minute matters most.
- Text is in English with common Filipino words, as on the rest of the site.
- Stories are written ahead of time and reviewed by the owner. The page does not use AI while it runs.
- Numbers are inspired by public Philippine data where that helps, and otherwise chosen so that the city is worth watching.
- The city starts with about 18,000 residents. One person on the street stands for many.
- The view keeps the direction of the wallpaper. Visitors can slide and zoom within limits, but not turn the city around, because its buildings are only drawn from the front.

## Out of scope

- Building road by road, money management in detail, elections and political parties
- Playing together, accounts, leaderboards and a server
- Real maps, live weather and live news
- Crime as an issue of its own, and epidemics modeled after a real one
- Replacing the wallpaper on the desktop
