# Contract: stories, choices and assumptions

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

This is an example of the format, not approved text.

## Rules for the format

- ✓ Conditions name things that exist in the [data model](../data-model.md), and at least one of 500 test cities reaches them.
- ✓ Every slot has a value. Text is inserted as text.
- ✓ A piece changes only qualities of a household. It never changes the city’s numbers, so a story can’t cause what the model did not.
- ✓ A choice has at least two answers besides waiting. Each has a gain, a cost, and an effect that comes later.
- ✓ No real names from a list of officials, parties, companies and disasters.

## Rules for the writing

1. **Conditions cause problems, people don’t.** Write “rents doubled”, not “squatters came”. Say informal settlers or families, not squatters.
2. **People act.** Neighbors organize, repair, argue and disagree. They don’t only suffer, and they don’t wait to be saved.
3. **Nobody is a lesson.** Vendors, guards, landlords and officials have reasons.
4. **Death is brief and plain.** No details, jokes or reward. The followed family has the last word.
5. **No answer is the right one.** Say what is unsure. Don’t praise or scold the visitor.
6. **Joy counts too.** At least a third of the pieces are about ordinary good days: a fiesta, a graduation, a first pay, a street game.
7. **Plain English**, with Filipino words that the scene explains.

## Assumptions

Each number that steers the city has an entry for “How this city thinks”:

| Field | Example |
| --- | --- |
| Rule | People leave sooner when they live far from work. |
| Kind | From a source, simplified from a source, or made up for this city |
| Source | A link that someone has opened and read |
| Leaves out | Families who can’t afford to leave |

✓ Every entry has all four, or says that it is made up.
