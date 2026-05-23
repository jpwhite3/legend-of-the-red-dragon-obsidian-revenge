#!/usr/bin/env node
/**
 * One-shot content extractor.
 *
 * Reads `reference/legend-of-the-green-dragon/lib/installer/installer_sqlstatements.php`
 * and writes typed TS modules into `src/lib/content/` for:
 *   - creatures (forest + graveyard, all levels)
 *   - weapons (themed sets, tier 1-15)
 *   - armor   (themed sets, tier 1-15)
 *   - masters (training partners, with LORD-canon name overrides)
 *   - titles (dragon-kill rank progression, gendered)
 *   - mounts (3 stable horses)
 *   - companions (2 hireable adventurers)
 *
 * Each emitted file is a plain TS module exporting a `const ... satisfies
 * readonly ...[]` array. We keep the data immutable so it's tree-shakeable
 * and lint-clean. Schemas in `src/lib/content/schema.ts` re-validate the
 * output in unit tests.
 *
 * Run with: `node scripts/port-content.mjs`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SQL_PATH = resolve(
	ROOT,
	'reference/legend-of-the-green-dragon/lib/installer/installer_sqlstatements.php'
);
const OUT_DIR = resolve(ROOT, 'src/lib/content');

/* -------------------------------------------------------------------------- */
/*                       LotGD -> LORD canon master rename                    */
/* -------------------------------------------------------------------------- */

/**
 * The original LORD master roster ran from Halder (level 1) up to Turgon
 * (the last trainer before the Red Dragon). LotGD uses a different cast.
 * For our recreation we keep the LotGD stat lines but restore the two
 * iconic LORD names so the bookends feel right.
 */
const MASTER_RENAMES = /** @type {Record<number, string>} */ ({
	1: 'Halder',
	14: 'Turgon'
});

/**
 * One-off textual fix-ups applied after parsing, before emitting. Used to:
 *   - replace stray references to renamed masters in flavor text
 *   - patch the corrupt non-ASCII byte in the original LotGD source
 *     (`Un\u00e9lith` -> `Unelith`)
 *   - tidy a known LotGD typo ("Mortimer teh" -> "Mortimer the")
 */
const FLAVOR_REWRITES = [
	[/Un\uFFFDlith/g, 'Unelith'],
	[/Mireraband/g, 'Halder'],
	[/Mortimer teh/g, 'Mortimer the']
];

function applyRewrites(s) {
	let out = s;
	for (const [pattern, replacement] of FLAVOR_REWRITES) {
		out = out.replace(pattern, replacement);
	}
	return out;
}

/* -------------------------------------------------------------------------- */
/*                          Tiny PHP / SQL VALUES parser                      */
/* -------------------------------------------------------------------------- */

/**
 * Apply PHP double-quoted string escapes. The outer SQL inserts are PHP DQ
 * strings, so `\\` collapses to `\` while all other `\X` sequences are
 * preserved verbatim (PHP DQ does NOT recognise `\'`).
 *
 * Subsequent SQL parsing then handles MySQL's `\'` and `''` apostrophe
 * escapes inside string literals.
 */
function decodePhpDoubleQuoted(s) {
	let out = '';
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (c === '\\' && i + 1 < s.length) {
			const n = s[i + 1];
			switch (n) {
				case '\\':
					out += '\\';
					i++;
					continue;
				case '"':
					out += '"';
					i++;
					continue;
				case 'n':
					out += '\n';
					i++;
					continue;
				case 'r':
					out += '\r';
					i++;
					continue;
				case 't':
					out += '\t';
					i++;
					continue;
				case '$':
					out += '$';
					i++;
					continue;
				default:
					out += c; // preserve `\'`, `\X` etc.
					continue;
			}
		}
		out += c;
	}
	return out;
}

/**
 * Parse a SQL VALUES tuple (the comma-separated payload between the outer
 * parens). Returns an array of typed tokens:
 *   - { type: 'null' }
 *   - { type: 'number', value: number }
 *   - { type: 'string', value: string }
 *
 * Inside string literals, both `''` and `\'` are treated as a literal
 * apostrophe (matches MySQL's default behaviour). `\\` is a literal `\`.
 */
function parseSqlTuple(payload) {
	const result = [];
	let i = 0;
	const n = payload.length;
	while (i < n) {
		while (i < n && (payload[i] === ' ' || payload[i] === '\t' || payload[i] === ',')) i++;
		if (i >= n) break;
		const c = payload[i];
		if (c === "'") {
			i++;
			let str = '';
			while (i < n) {
				const ch = payload[i];
				if (ch === '\\' && i + 1 < n) {
					const next = payload[i + 1];
					if (next === "'") {
						str += "'";
						i += 2;
						continue;
					}
					if (next === '\\') {
						str += '\\';
						i += 2;
						continue;
					}
					if (next === 'n') {
						str += '\n';
						i += 2;
						continue;
					}
					if (next === 'r') {
						str += '\r';
						i += 2;
						continue;
					}
					if (next === 't') {
						str += '\t';
						i += 2;
						continue;
					}
					str += next; // unknown -> keep payload char
					i += 2;
					continue;
				}
				if (ch === "'") {
					if (i + 1 < n && payload[i + 1] === "'") {
						str += "'";
						i += 2;
						continue;
					}
					i++;
					break;
				}
				str += ch;
				i++;
			}
			result.push({ type: 'string', value: str });
		} else if (c === '-' || c === '+' || c === '.' || (c >= '0' && c <= '9')) {
			let num = '';
			while (i < n && /[-+0-9.eE]/.test(payload[i])) {
				num += payload[i];
				i++;
			}
			result.push({ type: 'number', value: Number(num) });
		} else if (payload.slice(i, i + 4).toUpperCase() === 'NULL') {
			result.push({ type: 'null' });
			i += 4;
		} else {
			i++; // unknown token; skip so we don't infinite-loop
		}
	}
	return result;
}

function asString(v) {
	if (v.type === 'null') return '';
	if (v.type === 'string') return v.value;
	return String(v.value);
}
function asNullableString(v) {
	if (v.type === 'null') return null;
	if (v.type === 'string') return v.value;
	return String(v.value);
}
function asInt(v) {
	if (v.type === 'number') return v.value | 0;
	if (v.type === 'string' && v.value.trim() !== '') return parseInt(v.value, 10) | 0;
	return 0;
}
function asBool(v) {
	return asInt(v) === 1;
}

/* -------------------------------------------------------------------------- */
/*                              Per-table parsers                             */
/* -------------------------------------------------------------------------- */

/**
 * Match `INSERT INTO " . db_prefix("<table>") . " ... VALUES (<payload>)`
 * The payload is everything between the FIRST `VALUES (` and the LAST `)`
 * on the same statement (we operate line-by-line; LotGD keeps each insert
 * on a single PHP source line).
 */
function extractInserts(rawSrc, table) {
	const out = [];
	const tableMatch = `db_prefix("${table}")`;
	const lines = rawSrc.split(/\r?\n/);
	for (const line of lines) {
		if (!line.includes(tableMatch)) continue;
		if (!/INSERT INTO/i.test(line) && !/REPLACE INTO/i.test(line)) continue;
		const valuesIdx = line.indexOf('VALUES');
		if (valuesIdx === -1) continue;
		const openIdx = line.indexOf('(', valuesIdx);
		const closeIdx = line.lastIndexOf(')');
		if (openIdx === -1 || closeIdx === -1 || closeIdx <= openIdx) continue;
		const inner = line.slice(openIdx + 1, closeIdx);
		const decoded = decodePhpDoubleQuoted(inner);
		const tuple = parseSqlTuple(decoded);
		out.push(tuple);
	}
	return out;
}

/* -------------------------------------------------------------------------- */
/*                              Field cleanup pass                            */
/* -------------------------------------------------------------------------- */

/**
 * Strip LotGD inline color codes (`<digit> sequences and ` followed by a
 * letter) plus a few PHP template tokens we don't want leaking into UI.
 *
 * Examples seen in source:
 *   `0 `^ `& `b `5 `n   -> color/format toggles, all dropped
 *   %w %W %x %X %p %s   -> player/weapon templating; we preserve
 *                          %name %weapon for our own engine to
 *                          substitute later, leaving plain '%' alone.
 */
function cleanFlavor(text) {
	if (!text) return '';
	let s = text;
	// Drop LotGD color codes: backtick + single char (digit OR letter)
	s = s.replace(/`./g, '');
	// Squeeze runs of whitespace introduced by stripped codes.
	s = s
		.replace(/[ \t]+/g, ' ')
		.replace(/ ?\n ?/g, '\n')
		.trim();
	// Apply LORD-canon renames and known typo fixes.
	s = applyRewrites(s);
	return s;
}

/* -------------------------------------------------------------------------- */
/*                      Within-tier price + bonus variance                    */
/* -------------------------------------------------------------------------- */

/**
 * Deterministic 32-bit FNV-1a hash of a string. Used to bucket each
 * within-tier item into {weak, mid, strong} without leaking ordering off
 * the source file.
 */
function hashStr(s) {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/**
 * Annotate each item with a `bonus` and adjust `price` so within-tier picks
 * are meaningfully different:
 *
 *   bucket  | delta | bonus       | price multiplier
 *   --------|-------|-------------|-----------------
 *   weak    |   -1  | tier - 1    | 0.85
 *   mid     |    0  | tier        | 1.00
 *   strong  |   +1  | tier + 1    | 1.15
 *
 * Tier 1 weak items clamp bonus to 1 (no zero-bonus weapons) but keep the
 * 0.85 price discount so day-1 shoppers still see a cheaper option.
 * The buckets cycle deterministically by hash so the same name always
 * lands on the same offset across regenerations.
 *
 * Mutates the array in place.
 */
function applyWithinTierVariance(items) {
	const buckets = [
		{ delta: -1, mul: 0.85 },
		{ delta: 0, mul: 1.0 },
		{ delta: 1, mul: 1.15 }
	];
	for (const item of items) {
		const bucket = buckets[hashStr(item.name) % 3];
		const bonus = Math.max(1, item.tier + bucket.delta);
		const price = Math.max(1, Math.round(item.price * bucket.mul));
		item.bonus = bonus;
		item.price = price;
	}
}

/* -------------------------------------------------------------------------- */
/*                                  Writers                                   */
/* -------------------------------------------------------------------------- */

const HEADER = `// THIS FILE IS GENERATED BY scripts/port-content.mjs
// Source: reference/legend-of-the-green-dragon/lib/installer/installer_sqlstatements.php
// DO NOT EDIT BY HAND — re-run \`node scripts/port-content.mjs\` to refresh.
`;

function writeModule(filename, typeImport, varName, items) {
	const path = resolve(OUT_DIR, filename);
	const body = `${HEADER}
import type { ${typeImport} } from './schema';

export const ${varName}: readonly ${typeImport}[] = ${JSON.stringify(items, null, '\t')} as const;
`;
	writeFileSync(path, body, 'utf8');
	console.log(`  wrote ${filename} (${items.length} entries)`);
}

/* -------------------------------------------------------------------------- */
/*                                    Main                                    */
/* -------------------------------------------------------------------------- */

function main() {
	console.log(`Reading ${SQL_PATH}`);
	const src = readFileSync(SQL_PATH, 'utf8');
	mkdirSync(OUT_DIR, { recursive: true });

	/* --------------------------------- creatures ------------------------------- */
	{
		const tuples = extractInserts(src, 'creatures');
		// Some rows have 16 cols (legacy), some 15 (post-1.1.0 schema). The first 15
		// columns are identical; we only ever read the first 15.
		const seen = new Map(); // dedupe by id, last write wins
		for (const t of tuples) {
			if (t.length < 15) continue;
			const id = asInt(t[0]);
			if (id <= 0) continue;
			seen.set(id, {
				id,
				name: cleanFlavor(asString(t[1])),
				level: asInt(t[2]),
				weapon: cleanFlavor(asString(t[3])),
				winText: cleanFlavor(asString(t[4])),
				loseText: cleanFlavor(asString(t[5])),
				gold: asInt(t[6]),
				xp: asInt(t[7]),
				hp: asInt(t[8]),
				attack: asInt(t[9]),
				defense: asInt(t[10]),
				aiScript: asNullableString(t[11]),
				createdBy: asString(t[12]),
				forest: asBool(t[13]),
				graveyard: asBool(t[14])
			});
		}
		const creatures = Array.from(seen.values()).sort((a, b) => a.id - b.id);
		writeModule('creatures.ts', 'Creature', 'CREATURES', creatures);
	}

	/* ------------------------------- weapons / armor --------------------------- */
	for (const table of ['weapons', 'armor']) {
		const tuples = extractInserts(src, table);
		const items = [];
		for (const t of tuples) {
			if (t.length < 5) continue;
			items.push({
				name: cleanFlavor(asString(t[1])),
				price: asInt(t[2]),
				tier: asInt(t[3]),
				set: asInt(t[4])
			});
		}
		// Within each tier, deterministically spread items across a price/bonus
		// band so within-tier picks are meaningfully different. Cheaper items
		// give slightly less attack/defense; pricier ones give slightly more.
		// The original LORD price (= tier midpoint) is preserved as the median.
		applyWithinTierVariance(items);
		writeModule(`${table}.ts`, 'Item', table.toUpperCase(), items);
	}

	/* ---------------------------------- masters -------------------------------- */
	{
		const tuples = extractInserts(src, 'masters');
		const seen = new Map(); // last-write-wins so REPLACE rows override INSERT rows
		for (const t of tuples) {
			if (t.length < 11) continue;
			const id = asInt(t[0]);
			if (id <= 0) continue;
			const original = cleanFlavor(asString(t[1]));
			const renamed = MASTER_RENAMES[id];
			seen.set(id, {
				id,
				name: renamed ?? original,
				level: asInt(t[2]),
				weapon: cleanFlavor(asString(t[3])),
				winText: cleanFlavor(asString(t[4])),
				loseText: cleanFlavor(asString(t[5])),
				// t[6], t[7] are unused PHP NULLs (parallel to creature aiScript/createdBy)
				hp: asInt(t[8]),
				attack: asInt(t[9]),
				defense: asInt(t[10])
			});
		}
		const masters = Array.from(seen.values()).sort((a, b) => a.level - b.level);
		writeModule('masters.ts', 'Master', 'MASTERS', masters);
	}

	/* ---------------------------------- titles --------------------------------- */
	{
		const tuples = extractInserts(src, 'titles');
		const titles = [];
		for (const t of tuples) {
			if (t.length < 5) continue;
			titles.push({
				dragonKills: asInt(t[1]),
				masculine: cleanFlavor(asString(t[3])),
				feminine: cleanFlavor(asString(t[4]))
			});
		}
		titles.sort((a, b) => a.dragonKills - b.dragonKills);
		writeModule('titles.ts', 'Title', 'TITLES', titles);
	}

	/* ---------------------------------- mounts --------------------------------- */
	{
		const tuples = extractInserts(src, 'mounts');
		const mounts = [];
		// Column order (from lib/all_tables.php#mounts):
		//   0:mountid 1:mountname 2:mountdesc 3:mountcategory 4:mountbuff(blob)
		//   5:mountcostgems 6:mountcostgold 7:mountactive 8:mountforestfights
		//   9:newday 10:recharge 11:partrecharge 12:mountfeedcost
		//   13:mountlocation 14:mountdkcost
		for (const t of tuples) {
			if (t.length < 15) continue;
			// `mountbuff` is a PHP-serialised blob; we only need rounds + atkmod.
			const blob = asString(t[4]);
			const roundsMatch = blob.match(/"rounds";s:\d+:"([^"]+)"/);
			const atkMatch = blob.match(/"atkmod";s:\d+:"([^"]+)"/);
			mounts.push({
				id: asInt(t[0]),
				name: cleanFlavor(asString(t[1])),
				description: cleanFlavor(asString(t[2])),
				category: asString(t[3]),
				rounds: roundsMatch ? parseInt(roundsMatch[1], 10) : 0,
				attackMod: atkMatch ? parseFloat(atkMatch[1]) : 1,
				costDks: asInt(t[14]),
				costGems: asInt(t[5]),
				costGold: asInt(t[6])
			});
		}
		mounts.sort((a, b) => a.id - b.id);
		writeModule('mounts.ts', 'Mount', 'MOUNTS', mounts);
	}

	/* -------------------------------- companions ------------------------------- */
	{
		const tuples = extractInserts(src, 'companions');
		const companions = [];
		for (const t of tuples) {
			if (t.length < 19) continue;
			// Field order from the SQL column list:
			// (companionid, name, category, description,
			//  attack, attackperlevel, defense, defenseperlevel,
			//  maxhitpoints, maxhitpointsperlevel, abilities, cannotdie,
			//  cannotbehealed, companionlocation, companionactive,
			//  companioncostdks, companioncostgems, companioncostgold,
			//  jointext, dyingtext, allowinshades, allowinpvp, allowintrain)
			companions.push({
				id: asInt(t[0]),
				name: cleanFlavor(asString(t[1])),
				category: asString(t[2]),
				description: cleanFlavor(asString(t[3])),
				attack: asInt(t[4]),
				attackPerLevel: asInt(t[5]),
				defense: asInt(t[6]),
				defensePerLevel: asInt(t[7]),
				maxHp: asInt(t[8]),
				maxHpPerLevel: asInt(t[9]),
				costDks: asInt(t[15]),
				costGems: asInt(t[16]),
				costGold: asInt(t[17]),
				joinText: cleanFlavor(asString(t[18])),
				dyingText: cleanFlavor(asString(t[19]))
			});
		}
		companions.sort((a, b) => a.id - b.id);
		writeModule('companions.ts', 'Companion', 'COMPANIONS', companions);
	}

	console.log('Done.');
}

main();
