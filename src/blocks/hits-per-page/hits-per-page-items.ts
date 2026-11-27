export interface HitsPerPageItem {
	label?: string;
	value?: number;
	default?: boolean;
}

export interface RuntimeHitsPerPageItem {
	label: string;
	value: number;
	default: boolean;
}

export const normaliseHitsPerPageItems = (
	value: unknown
): HitsPerPageItem[] => {
	if ( ! Array.isArray( value ) ) {
		return [];
	}

	return value.map( ( item ) => {
		const option =
			item && 'object' === typeof item
				? ( item as Record< string, unknown > )
				: {};
		let itemValue: number | undefined;

		if (
			'number' === typeof option.value &&
			Number.isFinite( option.value )
		) {
			itemValue = option.value;
		} else if (
			'string' === typeof option.value &&
			'' !== option.value.trim()
		) {
			const parsed = Number( option.value );

			itemValue = Number.isFinite( parsed ) ? parsed : undefined;
		}

		return {
			label: 'string' === typeof option.label ? option.label : '',
			value: itemValue,
			default: true === option.default,
		};
	} );
};

export const getHitsPerPageItemLabel = (
	item: HitsPerPageItem,
	index: number
): string => {
	const label = ( item.label ?? '' ).trim();

	if ( '' !== label ) {
		return label;
	}

	if ( 'number' === typeof item.value && Number.isFinite( item.value ) ) {
		return `${ item.value } hits per page`;
	}

	return `Option ${ index + 1 }`;
};

/**
 * Convert editor items into the option objects InstantSearch expects.
 *
 * Invalid sizes are dropped and exactly one option is marked as the default.
 */
export const getRuntimeHitsPerPageItems = (
	items: HitsPerPageItem[]
): RuntimeHitsPerPageItem[] => {
	const runtimeItems = items
		.filter(
			( item ): item is HitsPerPageItem & { value: number } =>
				'number' === typeof item.value &&
				Number.isFinite( item.value ) &&
				item.value > 0
		)
		.map( ( item, index ) => ( {
			label: getHitsPerPageItemLabel( item, index ),
			value: item.value,
			default: true === item.default,
		} ) );

	let defaultFound = false;

	runtimeItems.forEach( ( item ) => {
		if ( item.default && ! defaultFound ) {
			defaultFound = true;
			return;
		}

		item.default = false;
	} );

	if ( ! defaultFound && runtimeItems.length ) {
		runtimeItems[ 0 ].default = true;
	}

	return runtimeItems;
};
