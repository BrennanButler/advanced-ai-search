export const DEFAULT_STATS_TEXT = 'results found in';
export const DEFAULT_NO_RESULTS_LABEL = 'No results found';

export interface StatsTextOptions {
	count: number;
	time?: number;
	text?: string;
	noResultsLabel?: string;
	showProcessingTime?: boolean;
}

const cleanLabel = ( value: string | undefined, fallback: string ): string => {
	const label = ( value ?? '' ).trim();

	return '' === label ? fallback : label;
};

export const formatStatsNumber = ( value: number ): string =>
	new Intl.NumberFormat().format(
		Number.isFinite( value ) ? Math.max( 0, value ) : 0
	);

/**
 * Build the text displayed by the stats widget.
 *
 * The editable phrase is inserted between the result count and the optional
 * processing time.
 *
 * @param options The result count, processing time and text settings.
 */
export const getStatsText = ( {
	count,
	time = 0,
	text,
	noResultsLabel,
	showProcessingTime = true,
}: StatsTextOptions ): string => {
	const total = Number.isFinite( count ) ? Math.max( 0, count ) : 0;

	if ( 0 === total ) {
		return cleanLabel( noResultsLabel, DEFAULT_NO_RESULTS_LABEL );
	}

	const phrase = cleanLabel( text, DEFAULT_STATS_TEXT );
	const fullText = `${ formatStatsNumber( total ) } ${ phrase }`;

	if ( ! showProcessingTime ) {
		return fullText;
	}

	const milliseconds = Number.isFinite( time ) ? Math.max( 0, time ) : 0;

	return `${ fullText } ${ Math.round( milliseconds ) }ms`;
};
