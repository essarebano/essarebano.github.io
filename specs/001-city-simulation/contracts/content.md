# Contract: stories, reactions and assumptions

The rules for every written piece. A test checks the ones marked with ✓. The owner reads all of them before they are published.

## Shape of a piece

```ts
{
  id: 'stall-lost-to-flood',
  when: { household: ['owns-stall'], record: { kind: 'flood', near: 'home', withinMonths: 2 } },
  text: '{name} found the stall in the next street, on its side, with the sign still on.',
  then: { household: { remove: ['owns-stall'], add: ['lost-stall'] } },
  uses: 1,
}
```

```ts
{ id: 'flood-cart-uphill', event: 'flood', does: 'protect', role: 'vendor', because: 'memory',
  text: 'Moving the cart uphill. This street flooded last year.' }
```

These are examples of the format, not approved text.

## Rules for the format

- ✓ Conditions name things that exist in the [data model](../data-model.md), and at least one of 500 test cities reaches them.
- ✓ Every slot has a value. Text is inserted as text.
- ✓ A piece changes only qualities of a household. It never changes the city’s numbers, so a story can’t cause what the model did not.
- ✓ A line about a person names a reason that the model used for that person.
- ✓ Every kind of event has lines for at least four kinds of reaction.
- ✓ No real names from a list of officials, parties, movements, companies and disasters.

## Rules for the writing

1. **Conditions cause problems, people don’t.** Write “rents doubled”, not “squatters came”. Say informal settlers or families, not squatters.
2. **People act.** Neighbors organize, repair, argue and disagree. They don’t only suffer, and they don’t wait to be saved.
3. **Panic is rare.** Write what people do, not “everyone panicked”. Screaming crowds are a movie habit.
4. **Rallies have reasons on every side.** Marchers, vendors who sell them water, and the driver who is late for a shift all get a line. No party colors, real slogans or clashes.
5. **Death is brief and plain.** No details, jokes or reward. The followed family has the last word.
6. **The end of the world is a legend.** It may be funny and strange. It is never told like one of the real disasters, and nobody is counted as dead because of it.
7. **Joy counts too.** At least a third of the pieces are about ordinary good days: a fiesta, a graduation, a first pay, a street game.
8. **Plain English**, with Filipino words that the scene explains.

## The Bakunawa

It belongs to living folklore, so its look must be original and its story must come from a proper source, not a retelling online. The text says that it is a legend and where it comes from.

## Assumptions

Each number that steers the city has an entry for “How this city thinks”:

| Field | Example |
| --- | --- |
| Rule | People who were flooded before leave earlier. |
| Kind | From a source, simplified from a source, or made up for this city |
| Source | A link that someone has opened and read |
| Leaves out | People who can’t leave because they care for someone |

✓ Every entry has all four, or says that it is made up.
