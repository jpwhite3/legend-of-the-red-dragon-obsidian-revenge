<script lang="ts">
	import { monsterFamilyFor, type MonsterFamily } from './families';

	type Props = {
		name: string;
		family?: MonsterFamily;
		decorative?: boolean;
	};
	let { name, family, decorative = true }: Props = $props();
	const resolved = $derived<MonsterFamily>(family ?? monsterFamilyFor(name));
</script>

<img
	src={`/monsters/monster-${resolved}.png`}
	alt={decorative ? '' : name}
	aria-hidden={decorative ? 'true' : undefined}
	loading="lazy"
	decoding="async"
	draggable="false"
	class="block aspect-square w-full rounded-md object-cover"
/>
