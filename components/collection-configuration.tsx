import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Card,
	CardBody,
	CardHeader,
	CheckboxControl,
	Notice,
	SelectControl,
	__experimentalGrid as Grid,
	__experimentalHeading as Heading,
	__experimentalHStack as HStack,
	__experimentalText as Text,
	__experimentalVStack as VStack,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { chevronDown, chevronUp, trash } from '@wordpress/icons';
import type { Dispatch, SetStateAction } from 'react';

interface CollectionField {
	path: string;
	label: string;
	type: string;
	searchable?: boolean;
	filterable?: boolean;
	sortable?: boolean;
}

interface CollectionProvider {
	id: string;
	label: string;
}

export interface CollectionConfigurationData {
	id: number;
	name: string;
	type_label: string;
	index_name?: string;
	settings?: Record< string, unknown >;
	record_count?: number | null;
	last_synced_at?: string | null;
	enabled_provider_ids?: string[];
}

export interface CollectionConfigurationType {
	record_schema?: CollectionField[];
	ranking?: string[];
	optional_providers?: CollectionProvider[];
}

interface CollectionConfigurationProps {
	collection: CollectionConfigurationData;
	type: CollectionConfigurationType | null;
	onSaved?: () => void;
}

interface SearchConfigResponse {
	data?: {
		applied?: boolean;
		message?: string;
		settings?: Record< string, unknown >;
	};
}

type NoticeStatus = 'success' | 'info' | 'warning' | 'error';

const STANDARD_RANKING_RULES = [
	'typo',
	'geo',
	'words',
	'filters',
	'proximity',
	'attribute',
	'exact',
	'custom',
];

const humanise = ( value: string ): string =>
	value
		.replace( /[._-]/g, ' ' )
		.replace( /\b\w/g, ( character ) => character.toUpperCase() );

const formatCount = ( value?: number | null ): string =>
	'number' === typeof value
		? new Intl.NumberFormat().format( value )
		: '—';

const formatDateTime = ( value?: string | null ): string => {
	if ( ! value ) {
		return 'Never';
	}

	const date = new Date( value );

	if ( Number.isNaN( date.getTime() ) ) {
		return '—';
	}

	return new Intl.DateTimeFormat( undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	} ).format( date );
};

const formatRankingRule = (
	rule: string,
	fields: CollectionField[]
): string => {
	const criteria: Record< string, string > = {
		typo: 'Typo tolerance',
		geo: 'Geo distance',
		words: 'Words',
		filters: 'Filters',
		proximity: 'Proximity',
		attribute: 'Attribute',
		exact: 'Exact matches',
		custom: 'Custom ranking',
	};

	if ( criteria[ rule ] ) {
		return criteria[ rule ];
	}

	const match = rule.match( /^(asc|desc)\((.+)\)$/ );

	if ( match ) {
		return `${
			'asc' === match[ 1 ] ? 'Ascending' : 'Descending'
		} ${ getLabel( fields, match[ 2 ] ) }`;
	}

	return humanise( rule );
};

const RANKING_RULE_DESCRIPTIONS: Record< string, string > = {
	typo: 'Ranks records with fewer typos in the query higher.',
	geo: 'Ranks results by distance when the query includes a location.',
	words: 'Ranks records that match more of the query words higher.',
	filters: 'Ranks records that match more of the active filters higher.',
	proximity:
		'Ranks records where the matched words appear closer together higher.',
	attribute:
		'Ranks matches in higher-priority searchable fields higher.',
	exact: 'Ranks exact matches above typo-tolerant matches.',
	custom: 'Applies custom rules, such as date or price, for business relevance.',
};

const describeRankingRule = (
	rule: string,
	fields: CollectionField[]
): string => {
	if ( RANKING_RULE_DESCRIPTIONS[ rule ] ) {
		return RANKING_RULE_DESCRIPTIONS[ rule ];
	}

	const match = rule.match( /^(asc|desc)\((.+)\)$/ );

	if ( match ) {
		const label = getLabel( fields, match[ 2 ] );

		return 'asc' === match[ 1 ]
			? `Sorts by ${ label } ascending: lowest or oldest first.`
			: `Sorts by ${ label } descending: highest or newest first.`;
	}

	return 'A custom ranking criterion.';
};

const readList = (
	settings: Record< string, unknown > | undefined,
	key: string,
	fallback: string[]
): string[] => {
	const value = settings?.[ key ];

	return Array.isArray( value ) &&
		value.every( ( item ) => 'string' === typeof item )
		? value
		: fallback;
};

const sameList = ( left: string[], right: string[] ): boolean =>
	left.length === right.length &&
	left.every( ( item, index ) => item === right[ index ] );

const getLabel = (
	fields: CollectionField[],
	path: string
): string =>
	fields.find( ( field ) => field.path === path )?.label ??
	humanise( path.split( '.' ).pop() ?? path );

const buildFieldOptions = (
	fields: CollectionField[],
	selected: string[],
	predicate: ( field: CollectionField ) => boolean
): CollectionField[] => {
	const options = fields.filter(
		( field ) => predicate( field ) || selected.includes( field.path )
	);

	selected.forEach( ( path ) => {
		if ( ! options.some( ( field ) => field.path === path ) ) {
			options.push( {
				path,
				label: getLabel( fields, path ),
				type: 'string',
			} );
		}
	} );

	return options;
};

const DetailItem = ( {
	label,
	value,
}: {
	label: string;
	value: string;
} ) => (
	<VStack spacing={ 0 }>
		<Text variant="muted" size="small">
			{ label }
		</Text>
		<Text>{ value || '—' }</Text>
	</VStack>
);

const FieldCheckboxes = ( {
	label,
	description,
	fields,
	selected,
	onToggle,
}: {
	label: string;
	description: string;
	fields: CollectionField[];
	selected: string[];
	onToggle: ( path: string, checked: boolean ) => void;
} ) => {
	// Show selected fields first, in their saved priority order, then the
	// remaining fields in schema order.
	const orderedFields = [
		...selected
			.map( ( path ) => fields.find( ( field ) => field.path === path ) )
			.filter( ( field ): field is CollectionField => Boolean( field ) ),
		...fields.filter( ( field ) => ! selected.includes( field.path ) ),
	];

	return (
		<VStack spacing={ 2 }>
			<VStack spacing={ 0 }>
				<Text weight={ 600 }>{ label }</Text>
				<Text variant="muted" size="small">
					{ description }
				</Text>
			</VStack>

			{ orderedFields.length ? (
				<div
					style={ {
						display: 'flex',
						flexDirection: 'column',
						gap: '2px',
						maxHeight: '240px',
						overflowY: 'auto',
						paddingRight: '4px',
					} }
				>
					{ orderedFields.map( ( field ) => (
						<CheckboxControl
							key={ field.path }
							label={ field.label }
							checked={ selected.includes( field.path ) }
							onChange={ ( checked ) =>
								onToggle( field.path, checked )
							}
						/>
					) ) }
				</div>
			) : (
				<Text variant="muted" size="small">
					No fields are available.
				</Text>
			) }
		</VStack>
	);
};

export const CollectionConfiguration = ( {
	collection,
	type,
	onSaved,
}: CollectionConfigurationProps ) => {
	const recordSchema = type?.record_schema ?? [];
	const defaultRanking = type?.ranking ?? [];

	const defaultSearchable = recordSchema
		.filter( ( field ) => field.searchable )
		.map( ( field ) => field.path );
	const defaultFacets = recordSchema
		.filter( ( field ) => field.filterable )
		.map( ( field ) => field.path );

	const [ searchable, setSearchable ] = useState< string[] >( () =>
		readList( collection.settings, 'searchable_attributes', defaultSearchable )
	);
	const [ facets, setFacets ] = useState< string[] >( () =>
		readList( collection.settings, 'facet_attributes', defaultFacets )
	);
	const [ ranking, setRanking ] = useState< string[] >( () =>
		readList( collection.settings, 'ranking', defaultRanking )
	);

	const [ customAttribute, setCustomAttribute ] = useState( '' );
	const [ customDirection, setCustomDirection ] = useState< 'asc' | 'desc' >(
		'desc'
	);
	const [ isSaving, setIsSaving ] = useState( false );
	const [ notice, setNotice ] = useState< {
		status: NoticeStatus;
		message: string;
	} | null >( null );

	const searchableOptions = buildFieldOptions(
		recordSchema,
		searchable,
		( field ) => Boolean( field.searchable )
	);
	const facetOptions = buildFieldOptions(
		recordSchema,
		facets,
		( field ) => Boolean( field.filterable )
	);

	const sortableFields = recordSchema.filter(
		( field ) =>
			field.sortable &&
			! ranking.some( ( rule ) =>
				rule.endsWith( `(${ field.path })` )
			)
	);

	const enabledProviders = ( collection.enabled_provider_ids ?? [] )
		.map(
			( providerId ) =>
				type?.optional_providers?.find(
					( provider ) => provider.id === providerId
				)?.label ?? humanise( providerId )
		)
		.filter( Boolean );

	const isDirty =
		! sameList(
			searchable,
			readList(
				collection.settings,
				'searchable_attributes',
				defaultSearchable
			)
		) ||
		! sameList(
			facets,
			readList( collection.settings, 'facet_attributes', defaultFacets )
		) ||
		! sameList(
			ranking,
			readList( collection.settings, 'ranking', defaultRanking )
		);

	const toggleField = (
		setter: Dispatch< SetStateAction< string[] > >
	) => ( path: string, checked: boolean ) => {
		setter( ( current ) =>
			checked
				? current.includes( path )
					? current
					: [ ...current, path ]
				: current.filter( ( item ) => item !== path )
		);
	};

	const moveRule = ( index: number, direction: -1 | 1 ) => {
		setRanking( ( current ) => {
			const target = index + direction;

			if ( target < 0 || target >= current.length ) {
				return current;
			}

			const next = [ ...current ];
			[ next[ index ], next[ target ] ] = [
				next[ target ],
				next[ index ],
			];

			return next;
		} );
	};

	const removeRule = ( index: number ) => {
		setRanking( ( current ) =>
			current.filter( ( _, position ) => position !== index )
		);
	};

	const addCustomRule = () => {
		if ( '' === customAttribute ) {
			return;
		}

		const rule = `${ customDirection }(${ customAttribute })`;

		if ( ranking.includes( rule ) ) {
			return;
		}

		setRanking( ( current ) => {
			const firstStandard = current.findIndex( ( item ) =>
				STANDARD_RANKING_RULES.includes( item )
			);
			const insertAt = -1 === firstStandard ? current.length : firstStandard;

			return [
				...current.slice( 0, insertAt ),
				rule,
				...current.slice( insertAt ),
			];
		} );

		setCustomAttribute( '' );
	};

	const resetDefaults = () => {
		setSearchable( defaultSearchable );
		setFacets( defaultFacets );
		setRanking( defaultRanking );
		setNotice( null );
	};

	const handleSave = () => {
		if ( isSaving ) {
			return;
		}

		setIsSaving( true );
		setNotice( null );

		apiFetch< SearchConfigResponse >( {
			path: `/intelligent-search/v1/collections/${ collection.id }/search-config`,
			method: 'POST',
			data: {
				searchable_attributes: searchable,
				facet_attributes: facets,
				ranking,
			},
		} )
			.then( ( response ) => {
				const saved = response.data?.settings;

				if ( saved ) {
					setSearchable(
						readList(
							saved,
							'searchable_attributes',
							defaultSearchable
						)
					);
					setFacets(
						readList( saved, 'facet_attributes', defaultFacets )
					);
					setRanking( readList( saved, 'ranking', defaultRanking ) );
				}

				setNotice( {
					status: response.data?.applied ? 'success' : 'warning',
					message:
						response.data?.message ??
						'Search configuration saved.',
				} );
				onSaved?.();
			} )
			.catch( ( error: unknown ) => {
				setNotice( {
					status: 'error',
					message:
						error instanceof Error
							? error.message
							: 'Unable to save the search configuration.',
				} );
			} )
			.finally( () => {
				setIsSaving( false );
			} );
	};

	return (
		<VStack spacing={ 4 }>
			<Card>
				<CardHeader>
					<Heading level={ 3 } style={ { margin: 0 } }>
						Collection details
					</Heading>
				</CardHeader>
				<CardBody>
					<Grid columns={ 2 } gap={ 3 }>
						<DetailItem
							label="Collection ID"
							value={ String( collection.id ) }
						/>
						<DetailItem
							label="Collection type"
							value={ collection.type_label }
						/>
						<DetailItem
							label="Algolia index"
							value={ collection.index_name ?? '' }
						/>
						<DetailItem
							label="Records"
							value={ formatCount( collection.record_count ) }
						/>
						<DetailItem
							label="Last sync"
							value={ formatDateTime(
								collection.last_synced_at
							) }
						/>
						<DetailItem
							label="Optional providers"
							value={
								enabledProviders.length
									? enabledProviders.join( ', ' )
									: 'None enabled'
							}
						/>
					</Grid>
				</CardBody>
			</Card>

			<Card>
				<CardHeader>
					<HStack justify="space-between" alignment="center">
						<VStack spacing={ 0 }>
							<Heading level={ 3 } style={ { margin: 0 } }>
								Search configuration
							</Heading>
							<Text variant="muted" size="small">
								Choose how this collection is searched, faceted
								and ranked.
							</Text>
						</VStack>
						<Button
							variant="tertiary"
							size="small"
							onClick={ resetDefaults }
						>
							Reset to defaults
						</Button>
					</HStack>
				</CardHeader>
				<CardBody>
					<VStack spacing={ 4 }>
						<Grid columns={ 2 } gap={ 4 }>
							<FieldCheckboxes
								label="Searchable fields"
								description="Attributes searched for query text. Listed in priority order."
								fields={ searchableOptions }
								selected={ searchable }
								onToggle={ toggleField( setSearchable ) }
							/>
							<FieldCheckboxes
								label="Facet fields"
								description="Attributes available for filtering and facets."
								fields={ facetOptions }
								selected={ facets }
								onToggle={ toggleField( setFacets ) }
							/>
						</Grid>

						<VStack spacing={ 2 }>
							<VStack spacing={ 0 }>
								<Text weight={ 600 }>Ranking</Text>
								<Text variant="muted" size="small">
									Records are ranked one criterion at a
									time, starting from the top.
								</Text>
							</VStack>

							{ ranking.length ? (
								<VStack spacing={ 1 }>
									{ ranking.map( ( rule, index ) => (
										<HStack
											key={ `${ rule }-${ index }` }
											spacing={ 2 }
											alignment="center"
											justify="flex-start"
											style={ {
												padding: '6px 8px',
												border: '1px solid #e0e0e0',
												borderRadius: '2px',
												background: '#fafafa',
											} }
										>
											<Text
												variant="muted"
												size="small"
												style={ { minWidth: '20px' } }
											>
												{ index + 1 }.
											</Text>
											<VStack
												spacing={ 0 }
												style={ {
													flex: 1,
													minWidth: 0,
												} }
											>
												<Text>
													{ formatRankingRule(
														rule,
														recordSchema
													) }
												</Text>
												<Text
													variant="muted"
													size="small"
												>
													{ describeRankingRule(
														rule,
														recordSchema
													) }
												</Text>
											</VStack>
											<Button
												icon={ chevronUp }
												label="Move up"
												size="small"
												disabled={ 0 === index }
												onClick={ () =>
													moveRule( index, -1 )
												}
											/>
											<Button
												icon={ chevronDown }
												label="Move down"
												size="small"
												disabled={
													ranking.length - 1 === index
												}
												onClick={ () =>
													moveRule( index, 1 )
												}
											/>
											<Button
												icon={ trash }
												label="Remove criterion"
												size="small"
												isDestructive
												onClick={ () =>
													removeRule( index )
												}
											/>
										</HStack>
									) ) }
								</VStack>
							) : (
								<Text variant="muted" size="small">
									Using the Algolia default ranking.
								</Text>
							) }

							{ sortableFields.length > 0 && (
								<HStack
									spacing={ 2 }
									alignment="flex-end"
									wrap
								>
									<div style={ { flex: 1, minWidth: '180px' } }>
										<SelectControl
											label="Add custom ranking"
											value={ customAttribute }
											options={ [
												{
													value: '',
													label: 'Choose a field…',
												},
												...sortableFields.map(
													( field ) => ( {
														value: field.path,
														label: field.label,
													} )
												),
											] }
											onChange={ setCustomAttribute }
											__nextHasNoMarginBottom
										/>
									</div>
									<SelectControl
										label="Direction"
										value={ customDirection }
										options={ [
											{
												value: 'desc',
												label: 'Descending',
											},
											{
												value: 'asc',
												label: 'Ascending',
											},
										] }
										onChange={ setCustomDirection }
										__nextHasNoMarginBottom
									/>
									<Button
										variant="secondary"
										onClick={ addCustomRule }
										disabled={ '' === customAttribute }
									>
										Add
									</Button>
								</HStack>
							) }
						</VStack>

						{ notice && (
							<Notice
								status={ notice.status }
								isDismissible
								onRemove={ () => setNotice( null ) }
							>
								{ notice.message }
							</Notice>
						) }

						<HStack justify="flex-end" spacing={ 2 } alignment="center">
							<Text variant="muted" size="small">
								Changes apply to the index immediately.
							</Text>
							<Button
								variant="primary"
								onClick={ handleSave }
								isBusy={ isSaving }
								disabled={ ! isDirty || isSaving }
							>
								Save search configuration
							</Button>
						</HStack>
					</VStack>
				</CardBody>
			</Card>
		</VStack>
	);
};

export default CollectionConfiguration;
