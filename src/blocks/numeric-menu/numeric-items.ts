export interface NumericRange {
	label?: string;
	start?: number;
	end?: number;
}

export const normaliseNumber = ( value: unknown ): number | undefined => {
	if ( 'number' === typeof value && Number.isFinite( value ) ) {
		return value;
	}

	if ( 'string' === typeof value && '' !== value.trim() ) {
		const parsed = Number( value );

		return Number.isFinite( parsed ) ? parsed : undefined;
	}

	return undefined;
};

export const normaliseNumericItems = ( value: unknown ): NumericRange[] => {
	if ( ! Array.isArray( value ) ) {
		return [];
	}

	return value.map( ( item ) => {
		const range =
			item && 'object' === typeof item
				? ( item as Record< string, unknown > )
				: {};

		return {
			label: 'string' === typeof range.label ? range.label : '',
			start: normaliseNumber( range.start ),
			end: normaliseNumber( range.end ),
		};
	} );
};

export const getNumericItemLabel = (
	item: NumericRange,
	index: number
): string => {
	const label = ( item.label ?? '' ).trim();

	if ( '' !== label ) {
		return label;
	}

	if ( undefined !== item.start && undefined !== item.end ) {
		return `${ item.start } to ${ item.end }`;
	}

	if ( undefined !== item.end ) {
		return `Under ${ item.end }`;
	}

	if ( undefined !== item.start ) {
		return `Over ${ item.start }`;
	}

	return `Range ${ index + 1 }`;
};
