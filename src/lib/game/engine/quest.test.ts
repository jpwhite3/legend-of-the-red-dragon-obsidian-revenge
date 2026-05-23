import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import {
	acquirePlotPoint,
	canAcquirePlotPoint,
	hasPlotPoint,
	isObsidianReady,
	pickEnding,
	plotProgress
} from './quest';
import { PLOT_POINTS_REQUIRED } from '$lib/content';

const fresh = (
	overrides: Parameters<typeof newWarrior>[0] = {
		name: 'Aerith',
		gender: 'Female',
		race: 'Human',
		className: 'Mystical'
	}
) => newWarrior(overrides);

describe('plot-point graph', () => {
	it("can't acquire a plot point whose prereqs are missing", () => {
		const s = fresh();
		// 'widows-lament' requires 'burned-letter'
		expect(canAcquirePlotPoint(s, 'widows-lament')).toBe(false);
		const r = acquirePlotPoint(s, 'widows-lament');
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('prereq-missing');
		expect(hasPlotPoint(s, 'widows-lament')).toBe(false);
	});

	it('acquires plot points in order along the canonical chain', () => {
		const s = fresh();
		const chain = [
			'burned-letter',
			'widows-lament',
			'sage-in-hollow',
			'ember-scale',
			'heartforge',
			'true-name',
			'old-kings-blade'
		] as const;
		for (const id of chain) {
			expect(canAcquirePlotPoint(s, id)).toBe(true);
			const r = acquirePlotPoint(s, id);
			expect(r.ok).toBe(true);
			expect(hasPlotPoint(s, id)).toBe(true);
		}
		expect(plotProgress(s)).toEqual({
			acquired: chain.length,
			total: PLOT_POINTS_REQUIRED.length
		});
	});

	it('refuses to acquire a plot point twice', () => {
		const s = fresh();
		acquirePlotPoint(s, 'burned-letter');
		const r = acquirePlotPoint(s, 'burned-letter');
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('already-acquired');
	});

	it('isObsidianReady is false until every required plot point is held', () => {
		const s = fresh();
		expect(isObsidianReady(s)).toBe(false);
		for (const id of PLOT_POINTS_REQUIRED) {
			acquirePlotPoint(s, id);
		}
		expect(isObsidianReady(s)).toBe(true);
	});

	it('rejects an unknown plot point id', () => {
		const s = fresh();
		// @ts-expect-error - intentional invalid id
		const r = acquirePlotPoint(s, 'nonsense');
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('unknown');
	});
});

describe('pickEnding', () => {
	it('prioritises marriage over class', () => {
		const s = fresh({ name: 'X', gender: 'Female', race: 'Human', className: 'Death Knight' });
		s.romance.married = true;
		s.romance.spouse = 'seth';
		expect(pickEnding(s)).toBe('married');
	});

	it('returns high-charm when not married and charm >= 75', () => {
		const s = fresh({ name: 'X', gender: 'Female', race: 'Human', className: 'Thieving' });
		s.player.charm = 80;
		expect(pickEnding(s)).toBe('high-charm');
	});

	it('falls through to class for low-charm bachelor warriors', () => {
		const dk = fresh({ name: 'D', gender: 'Male', race: 'Human', className: 'Death Knight' });
		const my = fresh({ name: 'M', gender: 'Female', race: 'Human', className: 'Mystical' });
		const th = fresh({ name: 'T', gender: 'Male', race: 'Human', className: 'Thieving' });
		expect(pickEnding(dk)).toBe('death-knight');
		expect(pickEnding(my)).toBe('mystical');
		expect(pickEnding(th)).toBe('thieving');
	});
});
