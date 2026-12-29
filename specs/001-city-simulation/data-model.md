# Data model: A living city simulation

The state that `packages/city` keeps, for [spec.md](spec.md). Names are proposals. Numbers marked with † are first guesses to be tuned in Milestone 0.

## City

| Field | Meaning | Rule |
| --- | --- | --- |
| `seed` | The city number | A whole number from 1 to 999,999 |
| `month` | Months since the start | Only grows |
| `stage` | Growing, booming, strained, declining, renewing or steady | Worked out from the last five years, never stored |
| `budget` | What the city can spend this year, in made-up units | From jobs and residents. Never below 0. |
| `care` | Share of the budget for drains, housing, health, transport and heritage | Adds up to 1. Changed by choices. |
| `districts`, `lots`, `groups`, `households` | See below | Fixed number of districts |
| `hazards`, `issues`, `choice` | What is going on now | At most one open choice |
| `records`, `chapters` | What happened | Only added to |

## District

There are six. Four exist in the wallpaper.

| District | Place | Character |
| --- | --- | --- |
| Avenue | The towers and the park | Many jobs, few homes, high rent |
| Village | The gated homes | High income, few people, high ground |
| Settlement | The dense homes across the avenue | Low rent, close to work, floods easily, unsure land rights |
| Station | The mall, trains and buses | Shops and travelers |
| Old Town | New. Behind the station. | Old houses, small shops, an aging population |
| Riverside | New. At the right edge. | Workshops and low homes on the lowest ground |

| Field | Meaning | Rule |
| --- | --- | --- |
| `homes`, `jobs` | Places to live and work | The sum of its lots |
| `rent` | Cost of a home against the average | From crowding, jobs and safety |
| `drains`, `health`, `transport` | Quality of services | 0 to 1. Wears down each month and rises with care. |
| `height` | Above the river | Fixed |
| `safety` | How safe people feel to stay | 0 to 1. Drops with damage and recovers slowly. |

## Lot

About 60, each tied to a place in the picture.

| Field | Meaning |
| --- | --- |
| `use` | Homes, offices, shops, services or green |
| `size` | Small, medium or tall |
| `built` | Month it was finished, for its age |
| `condition` | 0 to 1 |
| `stage` | See below |

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Building: demand and budget
  Building --> Used: finished
  Used --> Worn: age without care
  Worn --> Used: repaired
  Used --> Vacant: people or jobs left
  Worn --> Vacant: people or jobs left
  Vacant --> Used: low rent draws someone
  Used --> Damaged: hazard
  Worn --> Damaged: hazard
  Vacant --> Damaged: hazard
  Damaged --> Used: repaired
  Damaged --> Cleared: too costly to repair
  Vacant --> Cleared: sold
  Cleared --> Empty
  Building --> Empty: money ran out
```

## Resident group

A whole number for each district, of three incomes and five ages: 0–14, 15–29, 30–44, 45–59 and 60 or older. That makes 90 groups.

Each month:

`people after = people before + births − deaths + arrivals − departures ± moves between districts ± birthdays`

- Every part is a whole number. Fractions are kept and rounded in a way that repeats exactly.
- No group goes below 0.
- Birthdays and moves between districts add up to 0 for the city.
- Each part is a record with causes, and those add up to it.

People decide to move by comparing jobs, rent, safety, travel time and health here with a typical elsewhere. Leaving home has a cost, so small differences move nobody.

## Household

About 40 have names. They are drawn from the groups and add nobody.

| Field | Meaning |
| --- | --- |
| `name`, `members` | A made-up family, with ages and work |
| `home`, `income` | Its lot and group |
| `qualities` | What has happened to it, such as “owns a stall” or “lost a home” |
| `followed` | Whether the visitor follows it |

When people of its group leave, die or move, it can be one of them. Its story then has the same cause.

## Weather and hazard

| Month | Season | Can bring |
| --- | --- | --- |
| December to February | Cool and dry | Fire |
| March to May | Hot and dry | Heat, water shortage, fire |
| June to November | Wet | Rain, flood, typhoon, disease after a flood |

An earthquake can come in any month.

| Hazard | Warning | Hits hardest | Can lead to |
| --- | --- | --- | --- |
| Typhoon | Up to a shown day before | Weak roofs, exposed lots | Flood, no power |
| Flood | Rain colors | Low districts with poor drains | Disease, moving away |
| Fire | None | Dense, dry homes | Lost homes, a dispute over the land |
| Earthquake | None | Old or worn buildings | Fire, no water |
| Heat | Heat index | Older people, crowded homes | Water shortage |
| Disease | Cases rise first | Crowded homes with poor health care | Closed shops |

`damage = strength × what is exposed × how unprepared it is`

Stages: possible, warned, striking, urgent help, repair, over. Each large hazard has at least two years† of rest after it, unless another one caused it.

## Issue

A pressure from 0 to 100 in one district.

| Issue | Grows with | Eases with |
| --- | --- | --- |
| Housing and eviction | Rising rent, demand for land, unsure land rights | Homes on the same land, land rights, more homes |
| Commute | Jobs far from homes, poor transport | Transport, homes near work |
| Jobs and pay | Fewer jobs, short contracts, closed shops | Support for small shops, training |
| Inequality | A gap between districts in services and safety | Care where it is lowest |
| Health | Crowding, heat, floods, few clinics | Clinics, trees and shade, water |
| Development and heritage | High demand in the Old Town | Protection, reuse of old buildings |

Working abroad is part of jobs: it brings money home, and takes a parent away. An issue opens a choice when it stays above 70† for a year.

## Choice

| Field | Meaning |
| --- | --- |
| `from` | The issue or hazard behind it |
| `voices` | Two to four people it touches, with one line each |
| `answers` | Two or three, plus waiting. Each names who gains, who pays and what is unsure. |
| `effects` | What changes, and when. At least one arrives a year or more later. |
| `until` | The month in which waiting becomes the answer |

## Record, story and chapter

| Type | Fields |
| --- | --- |
| Record | `id`, `month`, `kind`, `place`, `size`, `causes` (earlier records or conditions), `households` |
| Story piece | `id`, conditions, text with slots, effects, how often it may be used |
| Chapter | `title`, first and last month, its records in order, text |

Small records older than ten years† are folded into yearly totals, so a save stays small.

## Save

| Field | Meaning |
| --- | --- |
| `version` | Raised when the model changes. An old city stays readable but cannot continue, and the page says so. |
| `seed`, `answers` | Enough to run the whole history again |
| `state` | The present, so that opening is instant |
| `check` | Finds a damaged save |

## Checks that always hold

1. Residents only change through the parts listed above, and the causes add up.
2. Residents live in homes. More people than homes shows as crowding, never as a missing person.
3. Every record has at least one cause, except the start and pure chance, which is named as such.
4. The same `seed`, `answers` and `version` give the same state in every month.
5. The picture, its speed and the visitor’s device never change the state.
