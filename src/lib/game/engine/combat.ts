/**
 * Pure combat reducers. Given a `GameState` (which carries the current
 * `world.combat` record) and a deterministic `Rng`, the reducers compute the
 * next state and a list of log events without touching IndexedDB, the DOM,
 * or any global state.
 *
 * Formulas are ported directly from
 *   - `lib/battle-skills.php#rolldamage`
 *   - `lib/battle-skills.php#report_power_move`
 *   - `battle.php` (surprise + multi-attack inner loops)
 *
 * Power moves trigger when the player's *post-bell-curve* attack roll exceeds
 * a multiple of their base attack (1.5x / 2x / 3x / 4x). They add a flat
 * bonus of `e_rand(crit/4, crit/2)` damage on top of the regular roll.
 */
import { TRIPLE_CRIT_CHANCE } from '../constants';
import { bellLord } from '../bell';
import type { Rng } from '../rng';
import type { CombatState, GameState } from '../schema';

/* -------------------------------------------------------------------------- */
/*                              Result envelope                               */
/* -------------------------------------------------------------------------- */

export type CombatEvent = {
	kind: 'info' | 'damage' | 'reward' | 'flavor' | 'system' | 'danger';
	text: string;
};

export type RoundResult = {
	events: CombatEvent[];
	resolved: 'victory' | 'defeat' | null;
};

/* -------------------------------------------------------------------------- */
/*                                Damage rolls                                */
/* -------------------------------------------------------------------------- */

export type DamageRoll = {
	/** Net damage dealt by the player to the creature (negative = creature riposted). */
	creatureDmg: number;
	/** Net damage dealt by the creature to the player (negative = player riposted). */
	selfDmg: number;
	/** Player's post-bell-curve attack roll, before sign flip. Used for power-move detection. */
	playerAttackRoll: number;
	/** Did the player's attack pool get tripled this round? */
	tripled: boolean;
};

/**
 * Single damage roll. Both sides roll once for offence and once for defence,
 * and net damage is `attackerRoll - defenderRoll` rounded to an integer.
 *
 * If the defender out-rolls the attacker, the result is halved and flipped
 * sign — this models "riposte" (the defender wounds the attacker).
 */
export function rollDamage(rng: Rng, state: GameState): DamageRoll {
	const enemy = state.world.combat?.enemy;
	if (!enemy) throw new Error('rollDamage called outside of combat');

	const player = state.player;

	let baseAtk = player.attack;
	const tripled = rng.next() < TRIPLE_CRIT_CHANCE;
	if (tripled) baseAtk *= 3;

	let creatureDmg = 0;
	let selfDmg = 0;
	let playerAttackRoll = 0;

	// LotGD's `do { ... } while (creaturedmg==0 && selfdmg==0)` — keep rolling
	// until at least one side lands a hit. Cap iterations to keep tests fast
	// in pathological RNG sequences.
	let guard = 32;
	while (guard-- > 0) {
		// Player offence vs creature defence
		const patkRoll = bellLord(rng, 0, baseAtk);
		const cdefRoll = bellLord(rng, 0, enemy.defense);
		playerAttackRoll = patkRoll;
		creatureDmg = -Math.trunc(cdefRoll - patkRoll);
		if (creatureDmg < 0) creatureDmg = Math.trunc(creatureDmg / 2);

		// Player defence vs creature offence
		const pdefRoll = bellLord(rng, 0, player.defense);
		const catkRoll = bellLord(rng, 0, enemy.attack);
		selfDmg = -Math.trunc(pdefRoll - catkRoll);
		if (selfDmg < 0) selfDmg = Math.trunc(selfDmg / 2);

		if (creatureDmg !== 0 || selfDmg !== 0) break;
	}

	return { creatureDmg, selfDmg, playerAttackRoll, tripled };
}

/* -------------------------------------------------------------------------- */
/*                                 Power moves                                */
/* -------------------------------------------------------------------------- */

export type PowerMove = 'minor' | 'normal' | 'double' | 'mega' | null;

export function classifyPowerMove(playerAttack: number, attackRoll: number): PowerMove {
	if (attackRoll <= playerAttack) return null;
	if (attackRoll > playerAttack * 4) return 'mega';
	if (attackRoll > playerAttack * 3) return 'double';
	if (attackRoll > playerAttack * 2) return 'normal';
	if (attackRoll > playerAttack * 1.5) return 'minor';
	return null;
}

export function applyPowerMove(
	rng: Rng,
	playerAttack: number,
	attackRoll: number,
	dmg: number
): { dmg: number; move: PowerMove } {
	const move = classifyPowerMove(playerAttack, attackRoll);
	if (move === null || dmg <= 0) return { dmg, move };
	const bonus = rng.int(Math.floor(attackRoll / 4), Math.floor(attackRoll / 2));
	return { dmg: Math.max(1, dmg + bonus), move };
}

const POWER_MOVE_TEXT: Record<NonNullable<PowerMove>, string> = {
	minor: 'You execute a minor power move!',
	normal: 'You execute a power move!',
	double: 'You execute a DOUBLE power move!!',
	mega: 'You execute a MEGA power move!!!'
};

/* -------------------------------------------------------------------------- */
/*                                  Surprise                                  */
/* -------------------------------------------------------------------------- */

/**
 * 50/50 surprise check applied at the start of a forest fight. If the player
 * is surprised the enemy gets a free attack before the player can act.
 */
export function rollSurprise(rng: Rng): boolean {
	return rng.next() < 0.5;
}

/* -------------------------------------------------------------------------- */
/*                              Round application                             */
/* -------------------------------------------------------------------------- */

/**
 * Run one round: player attacks, then (if both alive) enemy attacks back.
 * Returns the events and any resolution flag (victory/defeat/null).
 *
 * The dragon-kills "double-attack" mechanic (each side has a small chance to
 * land a second hit per round) is included; chance is capped at the player's
 * dragon-kill count. With 0 DKs each side just attacks once.
 */
export function applyAttackRound(rng: Rng, state: GameState): RoundResult {
	const events: CombatEvent[] = [];
	const combat = state.world.combat;
	if (!combat) throw new Error('applyAttackRound called outside of combat');

	const playerDouble = state.player.dragonKills;
	const enemyDouble = state.player.dragonKills;

	// --- Player offence loop ----------------------------------------------
	let resolved = playerOffenceLoop(rng, state, combat, events, playerDouble);
	if (resolved) return { events, resolved };

	// --- Enemy offence loop ----------------------------------------------
	resolved = enemyOffenceLoop(rng, state, combat, events, enemyDouble);
	if (resolved) return { events, resolved };

	return { events, resolved: null };
}

/**
 * Apply only the enemy's attack — used for the surprise round before the
 * player gets to act. The player still sets `playerTookDamage` if hit.
 */
export function applySurpriseAttack(rng: Rng, state: GameState): RoundResult {
	const events: CombatEvent[] = [];
	const combat = state.world.combat;
	if (!combat) throw new Error('applySurpriseAttack called outside of combat');
	const resolved = enemyOffenceLoop(rng, state, combat, events, 0);
	return { events, resolved };
}

/**
 * Try to flee. 1-in-3 chance of success per LotGD `forest.php#op==run`.
 * On failure the enemy gets a free swing.
 */
export function applyFlee(rng: Rng, state: GameState): { fled: boolean; result: RoundResult } {
	const fled = rng.int(0, 2) === 0;
	const events: CombatEvent[] = [];
	const combat = state.world.combat;
	if (!combat) throw new Error('applyFlee called outside of combat');
	if (fled) {
		events.push({ kind: 'info', text: 'You break and run, leaving the fight behind.' });
		state.world.combat = null;
		return { fled: true, result: { events, resolved: null } };
	}
	events.push({ kind: 'danger', text: 'You fail to flee!' });
	const resolved = enemyOffenceLoop(rng, state, combat, events, 0);
	return { fled: false, result: { events, resolved } };
}

/* -------------------------------------------------------------------------- */
/*                              Offence loops                                 */
/* -------------------------------------------------------------------------- */

function playerOffenceLoop(
	rng: Rng,
	state: GameState,
	combat: CombatState,
	events: CombatEvent[],
	chanceToDoubleStart: number
): 'victory' | 'defeat' | null {
	let chance = chanceToDoubleStart;
	for (;;) {
		const roll = rollDamage(rng, state);

		if (roll.tripled) {
			events.push({ kind: 'flavor', text: 'A burst of fortune triples your strike!' });
		}

		const { dmg: pmDmg, move } = applyPowerMove(
			rng,
			state.player.attack,
			roll.playerAttackRoll,
			roll.creatureDmg
		);

		if (pmDmg === 0) {
			events.push({
				kind: 'info',
				text: `You try to hit ${combat.enemy.name} but MISS!`
			});
		} else if (pmDmg < 0) {
			const dealt = -pmDmg;
			events.push({
				kind: 'damage',
				text: `You try to hit ${combat.enemy.name} but are RIPOSTED for ${dealt} damage!`
			});
			combat.playerTookDamage = true;
			state.player.hp = Math.max(0, state.player.hp - dealt);
			if (state.player.hp <= 0) return 'defeat';
		} else {
			if (move) events.push({ kind: 'flavor', text: POWER_MOVE_TEXT[move] });
			events.push({
				kind: 'damage',
				text: `You hit ${combat.enemy.name} for ${pmDmg} damage!`
			});
			combat.enemy.hp -= pmDmg;
			if (combat.enemy.hp <= 0) return 'victory';
		}

		// Multi-attack chance scales with dragon kills; identical to LotGD `ggchancetodouble`.
		if (chance <= 0) return null;
		const r = rng.int(0, 100);
		if (r >= chance) return null;
		chance -= r + 5;
		events.push({ kind: 'flavor', text: 'You strike again!' });
	}
}

function enemyOffenceLoop(
	rng: Rng,
	state: GameState,
	combat: CombatState,
	events: CombatEvent[],
	chanceToDoubleStart: number
): 'victory' | 'defeat' | null {
	let chance = chanceToDoubleStart;
	for (;;) {
		const roll = rollDamage(rng, state);

		if (roll.selfDmg === 0) {
			events.push({
				kind: 'info',
				text: `${combat.enemy.name} tries to hit you but MISSES!`
			});
		} else if (roll.selfDmg < 0) {
			const dealt = -roll.selfDmg;
			events.push({
				kind: 'damage',
				text: `${combat.enemy.name} tries to hit you but you RIPOSTE for ${dealt} damage!`
			});
			combat.enemy.hp -= dealt;
			if (combat.enemy.hp <= 0) return 'victory';
		} else {
			combat.playerTookDamage = true;
			state.player.hp = Math.max(0, state.player.hp - roll.selfDmg);
			events.push({
				kind: 'damage',
				text: `${combat.enemy.name} hits you for ${roll.selfDmg} damage!`
			});
			if (state.player.hp <= 0) return 'defeat';
		}

		if (chance <= 0) return null;
		const r = rng.int(0, 100);
		if (r >= chance) return null;
		chance -= r + 5;
		events.push({ kind: 'flavor', text: `${combat.enemy.name} attacks again!` });
	}
}
