import { commands, usage, type CommandName } from '@portfolio/shell';
import { portfolio } from '../portfolio/data';
import {
  accepts,
  assurance,
  changesSubject,
  chat,
  crisis,
  declines,
  facts,
  gameChoices,
  gameMenu,
  gameNames,
  gamePhrase,
  introduction,
  newContext,
  playGame,
  race,
  readsAsCommand,
  startGame,
  starters,
  unpublished,
  wantsGame,
  wayOut,
  type Choice,
  type Game,
  type Reply,
} from './chat';
import { isQuestion, normalize } from './dialogue';
import { chant } from './hands-art';
import type { Entry } from './Output';
import { correction, operators, unsupported } from './request';
import { aboutSkills } from './skills';
import { habit } from './system';
import type { useCompanion } from './useCompanion';

/** Who answers, and what the session knows at this line */
interface Host extends Pick<
  ReturnType<typeof useCompanion>,
  'enabled' | 'say' | 'talk' | 'knows'
> {
  /** The visitor has found Hammy, open or not. */
  found: boolean;
  /** The commands a typo can stand for */
  names: string[];
  /** The visitor said their name. */
  meet: (user: string) => void;
}

// The command that was meant, and one other place to go.
const useInstead = (name: string, run: string): Choice[] => [
  { label: 'Use ' + name, run },
  starters[name === 'help' ? 0 : 2],
];

/**
 * Answers lines that aren’t commands. It remembers the topic, an open offer and
 * the game until the page closes or the visitor asks it to forget.
 */
export function createConversation() {
  let context = newContext();
  let game: Game | null = null;

  /** Prints a reply, which Hammy says aloud when he is open. */
  function respond(reply: Reply, id: number, host: Host): Partial<Entry> {
    const { mood = 'grumpy', next, links, art, duel } = reply;
    // Hammy counts aloud, so his throw lands on the last word.
    const text = host.enabled && duel?.mine ? chant + reply.text : reply.text;
    context.invite = reply.invite ?? null;
    if (host.enabled) host.say(text, mood, id);
    return {
      command: 'answer',
      output: text,
      mood: host.enabled ? mood : undefined,
      next,
      links,
      art,
      duel,
    };
  }

  function begin(q: string, id: number, host: Host) {
    const started = startGame(q, context.turn, Math.random);
    if (!started) return null;
    context.turn++;
    game = started.game;
    return respond(started.reply, id, host);
  }

  /** The games, plus Hammy as an opponent once the visitor has found him. */
  function offerGames(id: number, host: Host) {
    const menu = gameMenu();
    if (host.found && !host.enabled)
      menu.next = [
        ...gameChoices,
        { label: 'Play with Hammy', run: 'Play with Hammy' },
      ];
    return respond(menu, id, host);
  }

  /** What the play command prints. */
  function play(arg: string, id: number, host: Host): Partial<Entry> {
    const name = normalize(arg);
    if (!name) return offerGames(id, host);
    const drive = race('play ' + name, host.enabled);
    if (drive) return respond(drive, id, host);
    return (
      begin(gamePhrase(name), id, host) ?? {
        output: `There’s no game called ${arg.trim()}. Pick one: ${gameNames.join(', ')}.`,
        error: true,
        next: gameChoices,
      }
    );
  }

  /** Answers a line that isn’t a command. */
  function converse(submitted: string, id: number, host: Host): Partial<Entry> {
    const { enabled, names } = host;
    const q = normalize(submitted);
    const { invite, offer, topic } = context;
    // Only chat() can carry a topic on.
    Object.assign(context, { invite: null, offer: null, topic: null });
    const answer = (reply: Reply) => respond(reply, id, host);
    const urgent = crisis(submitted);
    if (urgent) {
      game = null;
      return answer(urgent);
    }
    if (game && changesSubject(game, submitted)) game = null;
    if (game) {
      const turn = playGame(game, submitted);
      game = turn.game;
      return answer(turn.reply);
    }
    if (invite && accepts(q)) return converse(invite, id, host);
    if (invite && declines(q))
      return answer({
        text: 'No problem. What would you like to do next?',
        next: starters,
      });
    const started = begin(q, id, host);
    if (started) return started;
    if (wantsGame(q)) return offerGames(id, host);
    const drive = race(submitted, enabled);
    if (drive) return answer(drive);
    const local = habit(submitted);
    if (local) return { command: 'note', ...local };
    const skill = aboutSkills(submitted, portfolio.Skills, enabled);
    if (skill) return answer(skill);
    const personal = unpublished(submitted, enabled);
    if (personal) return answer(personal);
    const leaving = wayOut(submitted, enabled);
    if (leaving) return answer(leaving);

    const [first] = /^\S+/.exec(submitted)!;
    const typo = isQuestion(submitted) ? null : correction(submitted, names);
    const name = introduction(submitted);
    if (name) host.meet(name.split(' ')[0].toLowerCase());
    if (enabled && name) {
      context.name = name;
      return answer({
        text: name + '! That’s a good name. I’ll keep it until you leave.',
        mood: 'delighted',
      });
    }
    const known = host.knows(submitted);
    const plain =
      enabled && !known
        ? (facts(submitted, context.name, new Date()) ?? assurance(submitted))
        : null;
    if (plain) return answer(plain);
    if (enabled && (known || (!typo && !readsAsCommand(submitted)))) {
      const reply = host.talk(submitted, id);
      if (reply) {
        // Several of these lines offer a joke, so “yes” should tell one.
        if (/\bjoke\b/.test(q + ' ' + reply.text))
          context.invite = 'Tell me a joke';
        return {
          command: 'answer',
          output: reply.text,
          mood: reply.mood,
          art: reply.art,
          next: reply.lost ? starters : undefined,
        };
      }
    }
    if (!enabled) {
      Object.assign(context, { offer, topic });
      const reply = chat(submitted, context, new Date());
      if (reply && !(reply.vague && typo)) return answer(reply);
    }
    const command = first.toLowerCase();
    if (Object.hasOwn(commands, command))
      return {
        command: 'unknown',
        output: operators.test(submitted)
          ? unsupported
          : Object.hasOwn(usage, command)
            ? `Usage: ${usage[command as CommandName]}`
            : `${command} doesn’t take anything after it.`,
        error: true,
        next: useInstead(command, command),
      };
    return {
      command: 'unknown',
      error: true,
      output:
        `Command not found: ${first}. ` +
        (typo
          ? `Did you mean ${typo}?`
          : 'Type help to see what’s available, or ask in plain words.'),
      next: typo
        ? useInstead(
            typo,
            Object.hasOwn(usage, typo)
              ? typo + submitted.slice(first.length)
              : typo,
          )
        : starters,
    };
  }

  return {
    converse,
    play,
    isPlaying: () => game !== null,
    stopGame() {
      game = null;
    },
    /** A command came between, so “yes” no longer answers anything. */
    interrupt() {
      game = null;
      Object.assign(context, { invite: null, offer: null, topic: null });
    },
    forget() {
      game = null;
      context = newContext();
    },
  };
}
