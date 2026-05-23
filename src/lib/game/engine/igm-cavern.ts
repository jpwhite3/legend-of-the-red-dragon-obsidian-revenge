/**
 * Phase 10 IGM — The LORD Cavern.
 *
 * A second explorable realm that opens up at level 5, with a separate
 * daily fight quota (5 per day, independent of the forest's 10). Each
 * cave fight is a normal `forest`-context combat so that the existing
 * victory/defeat reducers route correctly — there's no separate XP or
 * gold formula. Sub-areas are scripted one-per-day activities that
 * reward gold, gems, HP, or charm.
 *
 * The Old Magician is also a Mate's-Revenge fall-back path: speaking
 * with him after the Red Dragon kill drops the Sage-in-the-Hollow plot
 * point if it has not already been acquired.
 */
import type { Rng } from '../rng';
import type { CombatEnemy, GameState } from '../schema';
import { CAVERN_LEVEL_GATE, CAVERN_TURNS_PER_DAY, MAX_LEVEL } from '../constants';
import { applySurpriseAttack, rollSurprise, type CombatEvent } from './combat';
import { acquirePlotPoint, hasPlotPoint } from './quest';

/* -------------------------------------------------------------------------- */
/*                                   Gate                                     */
/* -------------------------------------------------------------------------- */

export type CavernGate =
	| { ok: true }
	| {
			ok: false;
			reason: 'too-low-level' | 'used-today' | 'in-combat' | 'dead';
			levelsShort?: number;
	  };

export function canEnterCavern(state: GameState): CavernGate {
	if (!state.player.alive) return { ok: false, reason: 'dead' };
	if (state.world.combat) return { ok: false, reason: 'in-combat' };
	if (state.player.level < CAVERN_LEVEL_GATE) {
		return {
			ok: false,
			reason: 'too-low-level',
			levelsShort: CAVERN_LEVEL_GATE - state.player.level
		};
	}
	if (state.igm.lordCavern.fightsToday >= CAVERN_TURNS_PER_DAY) {
		return { ok: false, reason: 'used-today' };
	}
	return { ok: true };
}

/** Cavern fights remaining today. */
export function cavernFightsRemaining(state: GameState): number {
	return Math.max(0, CAVERN_TURNS_PER_DAY - state.igm.lordCavern.fightsToday);
}

/* -------------------------------------------------------------------------- */
/*                          Cavern creature pool                              */
/* -------------------------------------------------------------------------- */

type CavernCreatureTemplate = {
	name: string;
	weapon: string;
	winText: string;
	loseText: string;
};

/** Hand-rolled cave-themed creatures, level-band selected at draw time. */
const CAVERN_CREATURES: readonly CavernCreatureTemplate[] = [
	{
		name: 'a giant cave rat',
		weapon: 'yellow incisors',
		winText: 'The rat squeaks once, twitches, and is still.',
		loseText: 'The rat leaves you to the rest of the swarm.'
	},
	{
		name: 'a cluster of cave bats',
		weapon: 'whirring fangs',
		winText: 'You swat the last of them out of the air.',
		loseText: 'The dark fills with their squeaking laughter.'
	},
	{
		name: 'a troglodyte',
		weapon: 'a knapped stone axe',
		winText: 'It collapses with a flat grunt.',
		loseText: 'It drags you off into the deep dark.'
	},
	{
		name: 'a crystal golem',
		weapon: 'a quartz fist',
		winText: 'It shatters into a thousand winking shards.',
		loseText: 'You become the next layer of its accretion.'
	},
	{
		name: 'a lava drake',
		weapon: 'a furnace breath',
		winText: 'The drake guts cool to obsidian.',
		loseText: 'You make a stew the drake will remember.'
	},
	{
		name: 'a dwarvish brigand',
		weapon: 'a stout warhammer',
		winText: '"Curse you, surface-walker," it spits, then dies.',
		loseText: 'They take your pouch and leave you for the rats.'
	}
];

function makeCavernEnemy(rng: Rng, playerLevel: number): CombatEnemy {
	const tmpl = rng.pick(CAVERN_CREATURES);
	const lvl = Math.max(1, Math.min(MAX_LEVEL, playerLevel));
	// Cavern creatures track player level closely. HP/atk/def scale linearly
	// with level so the cavern stays interesting end-to-end without needing
	// a separate full creature table.
	const hp = 8 + lvl * 8;
	const attack = 1 + Math.floor(lvl * 1.1);
	const defense = 1 + Math.floor(lvl * 0.9);
	const gold = lvl * rng.int(8, 16);
	const xp = lvl * rng.int(10, 18);
	return {
		name: tmpl.name,
		level: lvl,
		weapon: tmpl.weapon,
		hp,
		maxHp: hp,
		attack,
		defense,
		gold,
		xp,
		winText: tmpl.winText,
		loseText: tmpl.loseText
	};
}

/* -------------------------------------------------------------------------- */
/*                              Search the cavern                             */
/* -------------------------------------------------------------------------- */

export type CavernSearchOutcome =
	| { kind: 'gated'; gate: CavernGate }
	| { kind: 'encounter'; enemy: CombatEnemy; surprise: boolean; events: CombatEvent[] };

export function searchCavern(rng: Rng, state: GameState): CavernSearchOutcome {
	const gate = canEnterCavern(state);
	if (!gate.ok) return { kind: 'gated', gate };

	state.igm.lordCavern.fightsToday += 1;
	state.igm.lordCavern.discovered = true;

	const enemy = makeCavernEnemy(rng, state.player.level);
	const surprise = rollSurprise(rng);
	state.world.combat = {
		context: 'cavern',
		enemy,
		playerTookDamage: false,
		surprised: surprise,
		resolved: null
	};
	const events: CombatEvent[] = [
		{
			kind: 'system',
			text: `Out of the gloom, ${enemy.name} comes for you with ${enemy.weapon}!`
		}
	];
	if (surprise) {
		events.push({ kind: 'danger', text: `${enemy.name} surprises you!` });
		const round = applySurpriseAttack(rng, state);
		events.push(...round.events);
	} else {
		events.push({ kind: 'flavor', text: 'You spot it first.' });
	}
	return { kind: 'encounter', enemy, surprise, events };
}

/* -------------------------------------------------------------------------- */
/*                                Sub-areas                                   */
/* -------------------------------------------------------------------------- */

export type SubAreaId = 'old-magician' | 'waterfall' | 'diamond-mine';

export type SubAreaResult =
	| { ok: true; events: CombatEvent[] }
	| { ok: false; reason: 'used-today' | 'too-low-level' | 'dead'; events: CombatEvent[] };

const ONCE_PER_DAY_FLAG = (id: SubAreaId) => `cavern:used:${id}`;

function alreadyUsedToday(state: GameState, id: SubAreaId): boolean {
	return state.igm.lordCavern.flags.includes(ONCE_PER_DAY_FLAG(id));
}

function markUsedToday(state: GameState, id: SubAreaId): void {
	if (!alreadyUsedToday(state, id)) {
		state.igm.lordCavern.flags.push(ONCE_PER_DAY_FLAG(id));
	}
}

function gateSubArea(state: GameState, id: SubAreaId): SubAreaResult | null {
	if (!state.player.alive) return { ok: false, reason: 'dead', events: [] };
	if (state.player.level < CAVERN_LEVEL_GATE) {
		return { ok: false, reason: 'too-low-level', events: [] };
	}
	if (alreadyUsedToday(state, id)) {
		return { ok: false, reason: 'used-today', events: [] };
	}
	return null;
}

/**
 * The Old Magician offers a 50/50 gold gamble: bet `level * 25` gold, win
 * double or lose it. Once per day. He also drops the Sage-in-the-Hollow
 * plot point if the player has progressed past the Widow's Lament without
 * meeting the sage in the forest.
 */
export function visitOldMagician(rng: Rng, state: GameState): SubAreaResult {
	const gate = gateSubArea(state, 'old-magician');
	if (gate) return gate;

	const events: CombatEvent[] = [];
	const stake = state.player.level * 25;

	// Plot fall-back path.
	if (
		state.quest.redDragonDefeated &&
		hasPlotPoint(state, 'widows-lament') &&
		!hasPlotPoint(state, 'sage-in-hollow')
	) {
		acquirePlotPoint(state, 'sage-in-hollow');
		events.push({
			kind: 'flavor',
			text: '"The hollow," he says without preamble. "Two leaning oaks. Past noon, when the light cuts. Go." His eyes are very bright.'
		});
		events.push({ kind: 'reward', text: 'New plot point: The Sage in the Hollow' });
	}

	if (state.player.gold < stake) {
		events.push({
			kind: 'flavor',
			text: `The magician shrugs. "Come back when you have ${stake} gold to risk."`
		});
		markUsedToday(state, 'old-magician');
		return { ok: true, events };
	}

	state.player.gold -= stake;
	const win = rng.next() < 0.5;
	if (win) {
		state.player.gold += stake * 2;
		events.push({
			kind: 'reward',
			text: `The magician laughs. "Lucky." You walk out with ${stake * 2} gold (net +${stake}).`
		});
	} else {
		events.push({
			kind: 'danger',
			text: `The magician shakes his head. The coin spins, lands wrong, and you've lost your ${stake}.`
		});
	}
	markUsedToday(state, 'old-magician');
	return { ok: true, events };
}

/**
 * Drink from the underground waterfall. Heals 25% of maxHp and grants a
 * small charm bump. Once per day.
 */
export function drinkWaterfall(_rng: Rng, state: GameState): SubAreaResult {
	const gate = gateSubArea(state, 'waterfall');
	if (gate) return gate;

	const heal = Math.ceil(state.player.maxHp * 0.25);
	const before = state.player.hp;
	state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
	const healed = state.player.hp - before;
	state.player.charm += 1;

	const events: CombatEvent[] = [
		{
			kind: 'flavor',
			text: 'The waterfall sings in a voice you almost recognise. You cup your hands and drink.'
		},
		{ kind: 'reward', text: `+${healed} HP, +1 charm.` }
	];
	markUsedToday(state, 'waterfall');
	return { ok: true, events };
}

/**
 * Mine the Diamond Mine. Costs HP, may drop 1-3 gems (small chance of
 * none). Once per day.
 */
export function mineDiamonds(rng: Rng, state: GameState): SubAreaResult {
	const gate = gateSubArea(state, 'diamond-mine');
	if (gate) return gate;

	const dmg = rng.int(3, 8);
	state.player.hp = Math.max(1, state.player.hp - dmg);

	const roll = rng.next();
	let gems = 0;
	if (roll < 0.15) gems = 0;
	else if (roll < 0.7) gems = 1;
	else if (roll < 0.95) gems = 2;
	else gems = 3;
	state.player.gems += gems;

	const events: CombatEvent[] = [
		{
			kind: 'damage',
			text: `You take ${dmg} HP swinging your pick at hard rock.`
		}
	];
	if (gems > 0) {
		events.push({
			kind: 'reward',
			text: `You pry ${gems} gem${gems === 1 ? '' : 's'} loose from the wall.`
		});
	} else {
		events.push({
			kind: 'flavor',
			text: 'Nothing today but blisters and a slow throbbing in your wrist.'
		});
	}
	markUsedToday(state, 'diamond-mine');
	return { ok: true, events };
}

/* -------------------------------------------------------------------------- */
/*                              Sub-area helpers                              */
/* -------------------------------------------------------------------------- */

export function subAreaUsedToday(state: GameState, id: SubAreaId): boolean {
	return alreadyUsedToday(state, id);
}
