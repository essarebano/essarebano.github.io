# Data model: Project LM, a living city to watch

The state that `packages/city` keeps, for [spec.md](spec.md). Names are proposals. Numbers marked with † are first guesses to be tuned in Milestone 0.

## City

| Field | Meaning | Rule |
| --- | --- | --- |
| `seed` | The city number | A whole number from 1 to 999,999 |
| `step` | Half hours since the start | Only grows. 48 steps make a shown day, and a shown day is a month. |
| `settings` | See [Setting](#setting) | |
| `changes` | Every change by the visitor, with its step | Only added to |
| `districts`, `buildings`, `groups`, `households` | See below | Fixed number of districts and buildings |
| `events`, `problems` | What is going on now | At most one large event, unless one causes another or the visitor starts it |
| `records`, `chapters` | What happened | Only added to |

## District

Ten, laid out like Makati in miniature with north at the top. The names are placeholders.

| District | Where | Modeled on the kind of place | Character |
| --- | --- | --- | --- |
| Avenue | Center | The business district | Towers, a park, many jobs and few homes |
| Crossing | East of the center | The malls and the station on the highway | Shoppers, buses, trains and the worst traffic |
| Villages | South and southeast | The gated villages | Large homes, trees and guards, on high ground |
| Old Town | North | The old center near the river | A church, the city hall, old houses, small bars and heritage |
| Riverbank | Far north | The river’s edge | Workshops, low homes and a ferry, on the lowest ground |
| Market | Northeast | The market by the bridge | Stalls, jeepneys, students and crowds from early morning |
| Rows | East | Row houses first built for soldiers | Narrow streets, basketball courts and strong neighbors |
| Westside | West | The dense western neighborhoods | Apartments, repair and surplus shops, and a creek that floods |
| Railside | Southwest | The railway and the elevated highway | A settlement by the tracks with unsure land rights |
| Interchange | South | The large road junction | Flyovers, offices, fumes and noise |

| Field | Meaning | Rule |
| --- | --- | --- |
| `homes`, `jobs`, `rent` | Places to live and work, and their cost | From its buildings, crowding and demand |
| `drains`, `clinics`, `transport` | Quality of services | 0 to 1 |
| `height` | Above the river | Fixed |
| `water`, `air`, `traffic`, `power` | Conditions right now | Follow events, settings and the hour |
| `memory` | How well people remember each kind of event | 0 to 1. Rises when it strikes and fades over years. |

## Building

Every building exists from the start.

| Field | Meaning |
| --- | --- |
| `use` | Homes, offices, shops, services or a landmark |
| `age`, `condition` | In years, and from 0 to 1 |
| `state` | In use, worn, empty, damaged, or under repair |

A damaged building is repaired, or stays behind a fence as a ruin until someone uses the place again. Nothing new is added to the map.

## Resident group

A whole number for each district, of three incomes and five ages: 0–14, 15–29, 30–44, 45–59 and 60 or older. That makes 150 groups.

Within each group, `well`, `ill`, `turned` and `recovered` add up to its people. Outside an outbreak everyone is well.

At the end of each shown day:

`people after = people before + births − deaths + arrivals − departures ± moves between districts ± birthdays`

- Every part is a whole number. Fractions are kept and rounded in a way that repeats exactly.
- No group goes below 0.
- Birthdays and moves between districts add up to 0 for the city.
- Each part is a record with causes, and those add up to it.

## Setting

| Setting | Steps, with the default first |
| --- | --- |
| Weather | By season, clear, rain, storm, extreme heat |
| Flood water | By weather, dry, streets under water, deep |
| Traffic | By the hour, light, heavy, gridlock |
| Air | By the city, clean, hazy, hazardous |
| Crowds | By the hour, quiet, packed |
| Unrest | By the city, calm, restless, angry |
| Sickness | By the city, none, spreading, severe |
| Residents | By the city, growing, shrinking |
| Random events | Normal, often, rare, off |
| Disasters among them | On, off |
| Apocalypse among them | Off, on |

A setting changes a condition and never a result. “Angry” makes rallies likely, and people still decide whether to join. Speed, length of a day, held hour, view and motion only change the picture, so they are not part of the city.

## Event

| Field | Meaning | Rule |
| --- | --- | --- |
| `kind` | See below | |
| `place` | A district, and a street or building in it | One where this kind can happen |
| `stage` | Building up, starting, at its height, ending, aftermath, over | Only moves forward |
| `strength` | 1 to 5 | |
| `causes` | A condition, a problem, another event, chance or “your setting” | At least one |

| Group | Kinds | How often † |
| --- | --- | --- |
| Small | Stalled bus, minor crash, lost dog, street game, filming, short power cut, burst pipe, argument over parking | About one a minute at normal speed, somewhere in the city |
| Gatherings | Rally, transport strike, fiesta, concert, race, payday sale, Christmas season | About every second shown day |
| Conditions | Rain, flood, haze, heat, gridlock | From the weather, the season and the streets |
| Disasters | Typhoon, deep flood, earthquake, fire, ashfall, blackout, sickness | About one in two years, then a rest of a year |
| The end | Zombie outbreak, and later the Bakunawa | Only when started or allowed |

One event can cause another. Heavy rain can bring a flood, a flood can stop traffic and spread sickness, an earthquake can start a fire, and high fares can lead to a strike. An event never waits for the visitor to look at it.

## Outbreak

An event that spreads. Sickness and the zombie outbreak use the same rules with different numbers.

| Field | Meaning | Rule |
| --- | --- | --- |
| `kind` | `sickness` or `zombies` | |
| `origin` | The first district | Chosen by chance alone, never by income |
| `counts` | Well, ill, turned and recovered in each group | Whole people. Only zombies have `turned`. |
| `links` | How freely people move between two districts | 0 to 1. Falls when people stay home or a bridge closes. |
| `cure` | Progress toward one | 0 to 100. Grows while clinics and power work. |
| `ending` | None yet, contained, cured or fallen | Set once |

Each half hour, in each district:

1. **Spread.** The well meet the ill and the turned. How many fall ill depends on crowding, on what people do and on how many are left to meet.
2. **Travel.** A few of the ill move along the roads and trains before anyone notices. This is how it reaches a new district.
3. **Turn or recover.** After some hours, the ill recover from a sickness. In a zombie outbreak they turn.
4. **Hold back.** People who bar doors, close bridges or draw the turned away lower the chance to meet.
5. **End.** It is contained when nobody is ill and the turned can reach no one, cured when `cure` is full, and the city has fallen when fewer than one in ten† residents are well.

A cure brings back most of the turned, who return to their homes. Without one, the turned slowly fade over the following months. They are recorded as lost, with the outbreak as the cause. A zombie outbreak takes 2 to 6 shown days†. Meanwhile, time does not run faster than **Quick**, and births, moves and rents wait.

## Reaction

For each event, stage, distance and resident group, the share of people who do each thing. The shares are whole percentages and add up to 100.

| Kind | Examples |
| --- | --- |
| Go on | Carry on, take another way, wait |
| Look | Watch, film, ask around |
| Protect | Take cover, wear a mask, go home, run from danger, bar the door, leave for a safer place, stay to guard the home, stock up |
| Together | Help a stranger, look for family, direct traffic, care for the ill, make noise to draw the turned away, clean up |
| Speak | Join, support from the side, object |
| Freeze | Stand still or run without a plan. Never more than 5 of 100†. Running from real danger is not panic. |

What changes the shares:

| Factor | Example |
| --- | --- |
| Warning | More people leave early and stock up |
| Memory | A district that flooded before leaves sooner, and one with many false alarms leaves later |
| Means | Without a car, savings or land rights, people leave later and guard their homes |
| Age | Children and older people need someone, so others help them |
| Work | Vendors save their goods first, and nurses and enforcers move toward trouble |
| Distance and hour | People nearby notice first. At night they are at home and asleep. |

News spreads from the place of the event to nearby streets, then by phone to the whole city. A sudden event starts with a moment of looking around, before people act.

## Person on the street

The picture shows a sample. A person has a role, a home, a temper and one action, taken from the shares above. Selecting them shows a line such as “Vendor, 52. She is moving her cart uphill because this street flooded last year.” People on the street are not saved, and nothing they do changes the city’s numbers.

## Problem

A pressure from 0 to 100 in one district.

| Problem | Grows with | On the street | Can cause |
| --- | --- | --- | --- |
| Housing and eviction | Rising rent, unsure land rights | Notices on doors, families with bundles | Rally, families leaving |
| Commute | Jobs far away, full trains, gridlock | Long lines, people walking home | Transport strike |
| Jobs and pay | Closed shops, short contracts | Shutters down, lines at an office | Rally, people leaving to work abroad |
| Inequality | A gap in services between districts | Dark streets beside bright ones | Rally |
| Health and air | Fumes, heat, crowding, few clinics | Masks, full clinics, empty courts | Sickness, people staying home |
| Development and heritage | Demand for land in the Old Town | A fence around an old house | Neighbors around the house |

## Household

About 40 have names. They are drawn from the groups and add nobody.

| Field | Meaning |
| --- | --- |
| `name`, `members` | A made-up family, with ages and work |
| `home`, `income` | Its building and group |
| `qualities` | What has happened to it, such as “owns a stall” or “lost a home” |
| `followed` | Whether the visitor follows it |

## Record, story and chapter

| Type | Fields |
| --- | --- |
| Record | `id`, `step`, `kind`, `place`, `size`, `causes`, `households` |
| Story piece | `id`, conditions, text with slots, changed qualities, how often it may be used |
| Chapter | `title`, first and last month, its records in order, text |

Small records older than a year† are folded into monthly totals, and those older than ten years† into yearly ones, so a save stays small.

## Save

| Field | Meaning |
| --- | --- |
| `version` | Raised when the model changes. An old city stays readable but cannot continue, and the app says so. |
| `seed`, `changes` | Enough to run the whole history again |
| `state` | The present, so that opening is instant |
| `before` | The day before an apocalypse, while one is under way or just over |
| `check` | Finds a damaged save |

## Checks that always hold

1. Residents only change through the parts listed above, and the causes add up.
2. The shares of a reaction add up to 100, and “freeze” stays at 5 or less.
3. Every event and record has at least one cause. Pure chance is named as such.
4. The same `seed`, `changes` and `version` give the same state at every step.
5. The picture, its speed, the zoom and the device never change the state.
6. The apocalypse never starts while its setting is off, unless the visitor starts it.
7. In every group, well, ill, turned and recovered add up to its people, and nobody turns without having met someone ill or turned. The first case is named as chance or “your setting”.
