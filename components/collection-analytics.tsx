import apiFetch from '@wordpress/api-fetch';

import {
	Button,
	Card,
	CardBody,
	CardHeader,
	Notice,
	__experimentalGrid as Grid,
	__experimentalHStack as HStack,
	__experimentalHeading as Heading,
	__experimentalText as Text,
	__experimentalVStack as VStack,
} from '@wordpress/components';

import { useCallback, useEffect, useState } from '@wordpress/element';

import { SelectControl, Skeleton } from '@wordpress/ui';

interface TopSearch {
	search: string;
	count: number;
	nb_hits: number | null;
	click_count: number;
	click_through_rate: number;
}

interface SearchWithoutResults {
	search: string;
	count: number;
	with_filter_count: number;
}

interface AnalyticsData {
	available: boolean;
	error: string;
	period?: {
		start: string;
		end: string;
		days: number;
	};
	searches: number;
	users: number;
	no_results_rate: number;
	no_results_count: number;
	click_through_rate: number;
	click_count: number;
	tracked_search_count: number;
	top_searches: TopSearch[];
	searches_no_results: SearchWithoutResults[];
}

interface CollectionAnalyticsProps {
	collectionId: number;
}

const formatCount = ( value: number ): string =>
	new Intl.NumberFormat().format( value );

const formatPercent = ( value: number ): string =>
	new Intl.NumberFormat( undefined, {
		style: 'percent',
		maximumFractionDigits: 1,
	} ).format( Number.isFinite( value ) ? value : 0 );

const formatSearch = ( value: string ): string =>
	'' === value.trim() ? '(empty search)' : value;

const PERIOD_ITEMS = [
	{ label: '7 days', value: '7' },
	{ label: '28 days', value: '28' },
	{ label: '90 days', value: '90' },
];

const MetricSkeleton = () => (
	<Card>
		<CardBody>
			<Skeleton style={ { height: 12, width: '45%' } } />
			<Skeleton
				style={ { height: 28, width: '65%', marginTop: '8px' } }
			/>
		</CardBody>
	</Card>
);

const ListSkeleton = () => (
	<Card>
		<CardHeader>
			<Skeleton style={ { height: 18, width: '40%' } } />
		</CardHeader>
		<CardBody>
			<VStack spacing={ 2 }>
				{ [ 0, 1, 2, 3, 4 ].map( ( index ) => (
					<Skeleton
						key={ index }
						style={ {
							height: 14,
							width: `${ 90 - index * 8 }%`,
						} }
					/>
				) ) }
			</VStack>
		</CardBody>
	</Card>
);

const MetricCard = ( {
	label,
	value,
	note,
}: {
	label: string;
	value: string;
	note?: string;
} ) => (
	<Card>
		<CardBody>
			<Text variant="muted" size="small">
				{ label }
			</Text>
			<Heading level={3} style={ { margin: '4px 0 0' } }>
				{ value }
			</Heading>
			{ note && (
				<Text variant="muted" size="small">
					{ note }
				</Text>
			) }
		</CardBody>
	</Card>
);

const SearchList = ( {
	title,
	items,
	emptyMessage,
}: {
	title: string;
	items: Array< { search: string; count: number; note?: string } >;
	emptyMessage: string;
} ) => (
	<Card>
		<CardHeader>
			<Heading level={4} style={ { margin: 0 } }>
				{ title }
			</Heading>
		</CardHeader>
		<CardBody>
			{ ! items.length ? (
				<Text variant="muted" size="small">
					{ emptyMessage }
				</Text>
			) : (
				<VStack spacing={ 2 }>
					{ items.map( ( item ) => (
						<HStack
							key={ item.search }
							justify="space-between"
							alignment="center"
						>
							<Text>{ formatSearch( item.search ) }</Text>
							<Text variant="muted" size="small">
								{ item.note ??
									`${ formatCount( item.count ) } searches` }
							</Text>
						</HStack>
					) ) }
				</VStack>
			) }
		</CardBody>
	</Card>
);

export const CollectionAnalytics = ( {
	collectionId,
}: CollectionAnalyticsProps ) => {
	const [ data, setData ] = useState< AnalyticsData | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const [ days, setDays ] = useState( 7 );

	const loadAnalytics = useCallback( () => {
		setIsLoading( true );
		setErrorMessage( '' );

		return apiFetch< { data?: AnalyticsData } >( {
			path: `/intelligent-search/v1/collections/analytics?collection_id=${ collectionId }&days=${ days }`,
		} )
			.then( ( response ) => {
				setData( response.data ?? null );
			} )
			.catch( ( error: unknown ) => {
				setErrorMessage(
					error instanceof Error
						? error.message
						: 'Unable to load collection analytics.'
				);
			} )
			.finally( () => {
				setIsLoading( false );
			} );
	}, [ collectionId, days ] );

	useEffect( () => {
		setData( null );
		loadAnalytics();
	}, [ loadAnalytics ] );

	const notice = errorMessage || ( data && ! data.available ? data.error : '' );
	const periodValue = 28 === days ? '28' : 90 === days ? '90' : '7';
	const selectedPeriod =
		PERIOD_ITEMS.find( ( item ) => item.value === periodValue ) ??
		PERIOD_ITEMS[ 0 ];

	return (
		<section
			aria-labelledby={ `collection-analytics-${ collectionId }` }
		>
			<VStack spacing={ 3 }>
				<HStack
					justify="space-between"
					alignment="center"
					spacing={ 3 }
				>
					<Heading
						level={ 2 }
						id={ `collection-analytics-${ collectionId }` }
						style={ { margin: 0 } }
					>
						Analytics
					</Heading>
					<SelectControl
						label="Time period"
						hideLabelFromVision
						size="compact"
						value={ selectedPeriod }
						items={ PERIOD_ITEMS }
						onValueChange={ ( item ) =>
							setDays( Number( item?.value ) || 7 )
						}
					/>
				</HStack>

				{ isLoading && (
					<VStack spacing={ 3 }>
						<Grid columns={ 2 } gap={ 3 }>
							{ [ 0, 1, 2, 3 ].map( ( index ) => (
								<MetricSkeleton key={ index } />
							) ) }
						</Grid>
						<Grid columns={ 2 } gap={ 3 }>
							<ListSkeleton />
							<ListSkeleton />
						</Grid>
					</VStack>
				) }

				{ ! isLoading && notice !== '' && (
					<>
						<Notice status="warning" isDismissible={ false }>
							{ notice }
						</Notice>
						<Button variant="link" onClick={ loadAnalytics }>
							Retry
						</Button>
					</>
				) }

				{ ! isLoading && notice === '' && data && (
					<>
						<Grid columns={ 2 } gap={ 3 }>
							<MetricCard
								label="Searches"
								value={ formatCount( data.searches ) }
							/>
							<MetricCard
								label="Users"
								value={ formatCount( data.users ) }
							/>
							<MetricCard
								label="No-results rate"
								value={ formatPercent(
									data.no_results_rate
								) }
								note={ `${ formatCount(
									data.no_results_count
								) } searches with no results` }
							/>
							<MetricCard
								label="Click-through rate"
								value={ formatPercent(
									data.click_through_rate
								) }
								note={ `${ formatCount(
									data.click_count
								) } clicks on ${ formatCount(
									data.tracked_search_count
								) } tracked searches` }
							/>
						</Grid>

						<Grid columns={ 2 } gap={ 3 }>
							<SearchList
								title="Top searches"
								items={ data.top_searches.map( ( item ) => ( {
									search: item.search,
									count: item.count,
									note:
										item.click_count > 0
											? `${ formatCount(
													item.count
											  ) } searches · ${ formatCount(
													item.click_count
											  ) } clicks`
											: undefined,
								} ) ) }
								emptyMessage="No search data for this period."
							/>
							<SearchList
								title="Searches with no results"
								items={ data.searches_no_results.map(
									( item ) => ( {
										search: item.search,
										count: item.count,
									} )
								) }
								emptyMessage="No no-result searches for this period."
							/>
						</Grid>
					</>
				) }
			</VStack>
		</section>
	);
};
