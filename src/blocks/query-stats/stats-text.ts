export const DEFAULT_RESULTS_LABEL = 'results found';
export const DEFAULT_RESULT_LABEL = 'result found';
export const DEFAULT_NO_RESULTS_LABEL = 'No results found';

export interface StatsTextOptions {
	count: number;
	time?: number;
	resultsLabel?: string;
	resultLabel?: string;
	noResultsLabel?: string;
	showProcessingTime?: boolean;
}

const cleanLabel = ( value: string | undefined, fallback: string ): string => {
	const label = ( value ?? '' ).trim();

	return '' === label ? fallback : label;
};

const formatNumber = ( value: number ): string =>
	new Intl.NumberFormat().format(
		Number.isFinite( value ) ? Math.max( 0, value ) : 0
	);

/**
 * Build the text displayed by the stats widget.
 *
 * Shared by the editor preview and the frontend widget so both use the same
 * pluralisation and number formatting.
 *
 * @param options The result count, processing time and labels.
 */
export const getStatsText = ( {
	count,
	time = 0,
	resultsLabel,
	resultLabel,
	noResultsLabel,
	showProcessingTime = true,
}: StatsTextOptions ): string => {
	const total = Number.isFinite( count ) ? Math.max( 0, count ) : 0;

	if ( 0 === total ) {
		return cleanLabel( noResultsLabel, DEFAULT_NO_RESULTS_LABEL );
	}

	const label =
		1 === total
			? cleanLabel( resultLabel, DEFAULT_RESULT_LABEL )
			: cleanLabel( resultsLabel, DEFAULT_RESULTS_LABEL );
	const text = `${ formatNumber( total ) } ${ label }`;

	if ( ! showProcessingTime ) {
		return text;
	}

	const milliseconds = Number.isFinite( time ) ? Math.max( 0, time ) : 0;

	return `${ text } in ${ Math.round( milliseconds ) }ms`;
};
