import { describe, expect, it } from 'vitest';
import { newWarrior } from '../factory';
import { forgeBlade } from './smith';
import { acquirePlotPoint, hasPlotPoint } from './quest';

const fresh = () =>
	newWarrior({ name: 'X', gender: 'Female', race: 'Human', className: 'Mystical' });

describe('forgeBlade', () => {
	it('refuses if the player does not yet know the forge', () => {
		const s = fresh();
		const r = forgeBlade(s);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('forge-not-known');
	});

	it('refuses if the player knows the forge but not the True Name', () => {
		const s = fresh();
		// Walk the chain up through 'heartforge'.
		s.quest.redDragonDefeated = true;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		acquirePlotPoint(s, 'heartforge');
		const r = forgeBlade(s);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('true-name-required');
	});

	it('forges the blade when the smith has both scale and name', () => {
		const s = fresh();
		s.quest.redDragonDefeated = true;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		acquirePlotPoint(s, 'heartforge');
		acquirePlotPoint(s, 'true-name');
		const r = forgeBlade(s);
		expect(r.ok).toBe(true);
		expect(hasPlotPoint(s, 'old-kings-blade')).toBe(true);
	});

	it('refuses to re-forge once the blade is in hand', () => {
		const s = fresh();
		s.quest.redDragonDefeated = true;
		acquirePlotPoint(s, 'burned-letter');
		acquirePlotPoint(s, 'widows-lament');
		acquirePlotPoint(s, 'sage-in-hollow');
		acquirePlotPoint(s, 'ember-scale');
		acquirePlotPoint(s, 'heartforge');
		acquirePlotPoint(s, 'true-name');
		forgeBlade(s);
		const r = forgeBlade(s);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toBe('already-forged');
	});
});
