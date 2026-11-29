import { DataForm } from '@wordpress/dataviews';
import type { Field } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	CheckboxControl,
	Dropdown,
	Icon,
	Notice,
	SelectControl,
	TextControl,
	Tooltip,
} from '@wordpress/components';
import { useEffect, useId, useMemo, useState } from '@wordpress/element';
import { check, chevronDown } from '@wordpress/icons';
import { Skeleton } from '@wordpress/ui';
import { Wizard } from 'wordpress-wizard';
import type { WizardStep } from 'wordpress-wizard';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import 'wordpress-wizard/style.css';

import DataPreview from './DataPreview';
import type {
	PreviewRecord,
	PreviewRecordField,
} from './DataPreview';

interface CollectionTypeOption {
	value: string;
	label: string;
}

export interface CollectionWizardValues {
	name: string;
	type_id: string;
	settings: Record< string, string >;
	optional_data_sources: string[];
}

interface CollectionTypeSetting {
	key: string;
	label: string;
	type: string;
	description?: string;
	default?: string | number;
	required?: boolean;
	options?: CollectionTypeOption[];
}

export interface CollectionType {
	type_id: string;
	label: string;
	description: string;
	long_description?: string;
	settings_schema?: CollectionTypeSetting[];
	record_schema?: PreviewRecordField[];
	optional_providers?: Array< {
		id: string;
		label: string;
		description?: string;
		plugin_name?: string;
	} >;
}

// WordPress admin/component design tokens. Values fall back to the default
// admin scheme so the collection steps still look right when a token is
// unavailable.
const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const ACCENT_DARK_COLOR = 'var( --wp-admin-theme-color-darker-20, #0a4b78 )';
const ACCENT_SOFT_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
const SUBTLE_COLOR = 'var( --wp-components-color-gray-600, #8c8f94 )';
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';
const SURFACE_COLOR = 'var( --wp-components-color-background, #fff )';
const HOVER_SURFACE = 'var( --wp-components-color-gray-100, #f6f7f7 )';

const EMPTY_VALUES: CollectionWizardValues = {
	name: '',
	type_id: '',
	settings: {},
	optional_data_sources: [],
};

const DETAILS_FIELDS: Field< CollectionWizardValues >[] = [
	{
		id: 'name',
		type: 'text',
		label: 'Collection Name',
		description: 'A name to identify this collection in the dashboard.',
		isValid: { required: true },
		placeholder: 'My collection',
	},
];

const DETAILS_FORM = {
	type: 'regular' as const,
	fields: [ 'name' ],
};

export const buildDefaultSettings = (
	collectionType?: CollectionType | null
): Record< string, string > => {
	const settings: Record< string, string > = {};

	( collectionType?.settings_schema ?? [] ).forEach( ( setting ) => {
		if (
			typeof setting.default !== 'undefined' &&
			setting.default !== null
		) {
			settings[ setting.key ] = String( setting.default );
			return;
		}

		if (
			setting.type === 'select' &&
			Array.isArray( setting.options ) &&
			setting.options.length > 0
		) {
			settings[ setting.key ] = String( setting.options[ 0 ].value );
			return;
		}

		settings[ setting.key ] = '';
	} );

	return settings;
};

const getCollectionType = (
	types: CollectionType[],
	typeId: string
): CollectionType | null =>
	types.find( ( type ) => type.type_id === typeId ) ?? types[ 0 ] ?? null;

export const getErrorText = ( error: unknown, fallback: string ): string => {
	if ( typeof error === 'string' && error !== '' ) {
		return error;
	}

	if ( error instanceof Error && error.message !== '' ) {
		return error.message;
	}

	if ( error && typeof error === 'object' && 'message' in error ) {
		const message = ( error as { message?: unknown } ).message;

		if ( typeof message === 'string' && message !== '' ) {
			return message;
		}
	}

	return fallback;
};

/**
 * Create a collection through the plugin REST API.
 *
 * Shared by the standalone collection wizard and the setup wizard.
 */
export const createCollection = async (
	values: CollectionWizardValues
): Promise< void > => {
	await apiFetch( {
		path: '/intelligent-search/v1/collections/',
		method: 'POST',
		data: {
			name: values.name.trim(),
			type_id: values.type_id,
			settings: values.settings,
			optional_data_sources: values.optional_data_sources,
		},
	} );
};

const CAPABILITY_DESCRIPTIONS: Record< string, string > = {
	searchable:
		'The field is indexed, so its content can be matched by search queries.',
	filterable:
		'The field can be used to refine search results, such as filtering by category or author.',
	sortable: 'The field can be used to sort the search results.',
};

const badgeStyle = {
	display: 'inline-flex',
	alignItems: 'center',
	padding: '1px 8px',
	borderRadius: '999px',
	fontSize: '11px',
	lineHeight: '18px',
	background:
		'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )',
	color: ACCENT_DARK_COLOR,
} as const;

interface CollectionTypeSelectProps {
	types: CollectionType[];
	value: string;
	onChange: ( typeId: string ) => void;
}

const CollectionTypeSelect = ( {
	types,
	value,
	onChange,
}: CollectionTypeSelectProps ) => {
	const selected = types.find( ( type ) => type.type_id === value ) ?? types[ 0 ];
	const listboxId = useId();
	const [ hoveredId, setHoveredId ] = useState< string | null >( null );

	const handleListboxKeyDown = (
		event: ReactKeyboardEvent< HTMLDivElement >
	) => {
		const options = Array.from(
			event.currentTarget.querySelectorAll< HTMLButtonElement >(
				'[role="option"]'
			)
		);
		if ( options.length === 0 ) {
			return;
		}

		const currentIndex = options.findIndex(
			( option ) => option === document.activeElement
		);

		let nextIndex = -1;
		switch ( event.key ) {
			case 'ArrowDown':
				nextIndex = ( currentIndex + 1 ) % options.length;
				break;
			case 'ArrowUp':
				nextIndex =
					( currentIndex - 1 + options.length ) % options.length;
				break;
			case 'Home':
				nextIndex = 0;
				break;
			case 'End':
				nextIndex = options.length - 1;
				break;
			default:
				return;
		}

		event.preventDefault();
		options[ nextIndex ]?.focus();
	};

	return (
		<Dropdown
			className="intelligent-search-collection-type-select"
			style={ { display: 'flex', justifyContent: 'center' } }
			popoverProps={ { placement: 'bottom' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<button
					type="button"
					onClick={ onToggle }
					aria-expanded={ isOpen }
					aria-haspopup="listbox"
					aria-controls={ listboxId }
					style={ {
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '12px',
						width: '480px',
						maxWidth: '100%',
						padding: '12px 16px',
						background: SURFACE_COLOR,
						border: `1px solid ${ BORDER_COLOR }`,
						borderRadius: '8px',
						cursor: 'pointer',
						textAlign: 'left',
					} }
				>
					<span
						style={ {
							display: 'flex',
							flexDirection: 'column',
							gap: '3px',
							minWidth: 0,
						} }
					>
						<span
							style={ {
								fontSize: '14px',
								fontWeight: 600,
								color: TEXT_COLOR,
							} }
						>
							{ selected?.label }
						</span>
						<span style={ { fontSize: '12.5px', color: MUTED_COLOR } }>
							{ selected?.description }
						</span>
					</span>
					<Icon
						icon={ chevronDown }
						size={ 20 }
						style={ { color: SUBTLE_COLOR, flexShrink: 0 } }
					/>
				</button>
			) }
			renderContent={ ( { onClose } ) => (
				<div
					id={ listboxId }
					role="listbox"
					aria-label="Collection type"
					onKeyDown={ handleListboxKeyDown }
					style={ {
						display: 'flex',
						flexDirection: 'column',
						gap: '4px',
						padding: '6px',
						minWidth: '480px',
					} }
				>
					{ types.map( ( type ) => {
						const isSelected = type.type_id === value;
						const isHovered = hoveredId === type.type_id;

						return (
							<button
								key={ type.type_id }
								type="button"
								role="option"
								aria-selected={ isSelected }
								onClick={ () => {
									onChange( type.type_id );
									onClose();
								} }
								onMouseEnter={ () => setHoveredId( type.type_id ) }
								onMouseLeave={ () => setHoveredId( null ) }
								style={ {
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: '12px',
									width: '100%',
									padding: '10px 12px',
									background: isSelected
										? ACCENT_SOFT_COLOR
										: isHovered
										? HOVER_SURFACE
										: 'transparent',
									border: 'none',
									borderRadius: '6px',
									cursor: 'pointer',
									textAlign: 'left',
								} }
							>
								<span
									style={ {
										display: 'flex',
										flexDirection: 'column',
										gap: '2px',
										minWidth: 0,
									} }
								>
									<span
										style={ {
											fontSize: '13px',
											fontWeight: 600,
											color: TEXT_COLOR,
										} }
									>
										{ type.label }
									</span>
									<span
										style={ {
											fontSize: '12px',
											color: MUTED_COLOR,
										} }
									>
										{ type.description }
									</span>
								</span>
								{ isSelected && (
									<Icon
										icon={ check }
										size={ 18 }
										style={ {
											color: ACCENT_COLOR,
											flexShrink: 0,
										} }
									/>
								) }
							</button>
						);
					} ) }
				</div>
			) }
		/>
	);
};

export const CollectionTypesSkeleton = ( {
	label = 'Loading collection types',
}: {
	label?: string;
} = {} ) => (
	<div
		role="status"
		aria-label={ label }
		style={ { padding: '24px 0' } }
	>
		<Skeleton
			style={ {
				height: 20,
				width: '40%',
				marginBottom: '12px',
			} }
		/>
		<Skeleton
			style={ {
				height: 14,
				width: '80%',
				marginBottom: '24px',
			} }
		/>
		<Skeleton
			style={ {
				height: 44,
				width: '100%',
				marginBottom: '12px',
			} }
		/>
		<Skeleton
			style={ {
				height: 44,
				width: '100%',
				marginBottom: '12px',
			} }
		/>
		<Skeleton style={ { height: 44, width: '60%' } } />
	</div>
);

interface CollectionPreviewStepProps {
	values: CollectionWizardValues;
	selectedType: CollectionType | null;
}

const CollectionPreviewStep = ( {
	values,
	selectedType,
}: CollectionPreviewStepProps ) => {
	const [ records, setRecords ] = useState< PreviewRecord[] >( [] );
	const [ isPreviewLoading, setIsPreviewLoading ] = useState( false );
	const [ previewError, setPreviewError ] = useState( '' );

	const previewPayload = useMemo(
		() => ( {
			type_id: selectedType?.type_id ?? '',
			settings: values.settings,
			optional_data_sources: values.optional_data_sources,
		} ),
		[ selectedType?.type_id, values.settings, values.optional_data_sources ]
	);

	useEffect( () => {
		if ( ! selectedType ) {
			setRecords( [] );
			setIsPreviewLoading( false );
			setPreviewError( '' );
			return;
		}

		let isCurrentRequest = true;
		setRecords( [] );
		setIsPreviewLoading( true );
		setPreviewError( '' );

		const timeoutId = window.setTimeout( () => {
			apiFetch< { data?: PreviewRecord[] } >( {
				path: '/intelligent-search/v1/collections/preview',
				method: 'POST',
				data: previewPayload,
			} )
				.then( ( response ) => {
					if ( isCurrentRequest ) {
						setRecords( response.data ?? [] );
					}
				} )
				.catch( ( error: unknown ) => {
					if ( isCurrentRequest ) {
						setPreviewError(
							getErrorText(
								error,
								'Unable to load the collection preview.'
							)
						);
						setRecords( [] );
					}
				} )
				.finally( () => {
					if ( isCurrentRequest ) {
						setIsPreviewLoading( false );
					}
				} );
		}, 350 );

		return () => {
			isCurrentRequest = false;
			window.clearTimeout( timeoutId );
		};
	}, [ selectedType, previewPayload ] );

	const summary = useMemo(
		() => [
			{ label: 'Name', value: values.name.trim() || '—' },
			{ label: 'Type', value: selectedType?.label ?? '—' },
		],
		[ values.name, selectedType?.label ]
	);

	return (
		<DataPreview
			records={ records }
			isLoading={ isPreviewLoading }
			errorMessage={ previewError }
			recordSchema={ selectedType?.record_schema ?? [] }
			summary={ summary }
		/>
	);
};

export const detailsStep = < TValues extends CollectionWizardValues >(
	options: { title?: string } = {}
): WizardStep< TValues > => (
	{
		id: 'details',
		title: options.title ?? 'Create a data collection',
		description: 'Start by giving it a memorable name.',
		validate: ( values ) =>
			values.name.trim()
				? null
				: 'Please enter a collection name.',
		content: ( { values, setValue } ) => (
			<DataForm
				data={ values }
				fields={ DETAILS_FIELDS }
				form={ DETAILS_FORM }
				onChange={ ( nextValue ) => {
					if ( typeof nextValue.name === 'string' ) {
						setValue( 'name', nextValue.name );
					}
				} }
			/>
		),
	}
);

export const typeStep = < TValues extends CollectionWizardValues >(
	types: CollectionType[]
): WizardStep< TValues > => (
	{
		id: 'collection-type',
		title: 'Choose a collection type',
		validate: ( values ) => {
			const selectedType = getCollectionType(
				types,
				values.type_id
			);
			const requiredSettingKeys = (
				selectedType?.settings_schema ?? []
			)
				.filter( ( setting ) => setting.required )
				.map( ( setting ) => setting.key );
			const missingRequiredValue = requiredSettingKeys.find(
				( key ) =>
					! String( values.settings?.[ key ] ?? '' ).trim()
			);

			if ( ! values.type_id || missingRequiredValue ) {
				return 'Please select a collection type and complete all required settings.';
			}

			return null;
		},
		content: ( { values, setValue } ) => {
			const selectedType = getCollectionType(
				types,
				values.type_id
			);
			const settingsSchema = selectedType?.settings_schema ?? [];

			const handleTypeChange = ( typeId: string ) => {
				const nextType = getCollectionType(
					types,
					typeId
				);
				const nextDefaults = buildDefaultSettings( nextType );

				setValue( 'type_id', typeId );
				setValue( 'settings', {
					...nextDefaults,
					...values.settings,
				} );
				setValue( 'optional_data_sources', [] );
			};

			const handleSettingChange = (
				key: string,
				value: string
			) => {
				setValue( 'settings', {
					...values.settings,
					[ key ]: value,
				} );
			};

			return (
				<div>
					<CollectionTypeSelect
						types={ types }
						value={ values.type_id }
						onChange={ handleTypeChange }
					/>

					{ selectedType?.long_description && (
						<p
							style={ {
								margin: '16px 0 0',
								fontSize: '13px',
								lineHeight: '1.6',
								color: MUTED_COLOR,
								textAlign: 'center',
							} }
						>
							{ selectedType.long_description }
						</p>
					) }

					{ settingsSchema.length > 0 && (
						<section
							style={ {
								marginTop: '32px',
								padding: '20px',
								border: `1px solid ${ BORDER_COLOR }`,
								borderRadius: '8px',
							} }
						>
							<h3
								style={ {
									margin: '0 0 4px',
									fontSize: '14px',
									fontWeight: 600,
									color: TEXT_COLOR,
								} }
							>
								Settings
							</h3>
							<p
								style={ {
									margin: '0 0 16px',
									fontSize: '12.5px',
									color: MUTED_COLOR,
								} }
							>
								Configure this collection type.
							</p>
							<div
								style={ {
									display: 'grid',
									gridTemplateColumns:
										'repeat( 2, minmax( 0, 1fr ) )',
									gap: '16px',
								} }
							>
								{ settingsSchema.map( ( setting ) => {
									const value =
										values.settings?.[
											setting.key
										] ?? '';
									const isSelect =
										setting.type === 'select' &&
										Array.isArray(
											setting.options
										);

									return isSelect ? (
										<SelectControl
											key={ setting.key }
											label={ setting.label }
											help={ setting.description }
											value={ value }
											options={ (
												setting.options ?? []
											).map( ( option ) => ( {
												value: String(
													option.value
												),
												label: option.label,
											} ) ) }
											onChange={ ( next ) =>
												handleSettingChange(
													setting.key,
													next
												)
											}
										/>
									) : (
										<TextControl
											key={ setting.key }
											label={ setting.label }
											help={ setting.description }
											value={ value }
											onChange={ ( next ) =>
												handleSettingChange(
													setting.key,
													next
												)
											}
										/>
									);
								} ) }
							</div>
						</section>
					) }
				</div>
			);
		},
	}
);

export const fieldsStep = < TValues extends CollectionWizardValues >(
	types: CollectionType[]
): WizardStep< TValues > => (
	{
		id: 'fields',
		title: 'Choose record fields',
		content: ( { values, setValue } ) => {
			const selectedType = getCollectionType(
				types,
				values.type_id
			);

			if ( ! selectedType ) {
				return <p>Choose a collection type first.</p>;
			}

			return (
				<div>
					<section style={ { marginBottom: '32px' } }>
						<h2
							style={ {
								margin: '0 0 4px',
								fontSize: '16px',
								color: TEXT_COLOR,
							} }
						>
							Default fields
						</h2>
						<p
							style={ {
								margin: '0 0 8px',
								fontSize: '13px',
								color: MUTED_COLOR,
							} }
						>
							These fields are always included for this
							collection type.
						</p>
						{ selectedType.record_schema?.length ? (
							<table
								style={ {
									width: '100%',
									borderCollapse: 'collapse',
									marginTop: '16px',
									marginBottom: '24px',
								} }
							>
								<thead>
									<tr>
										<th
											style={ {
												textAlign: 'left',
												fontSize: '12px',
												fontWeight: 600,
												color: MUTED_COLOR,
												padding: '0 0 8px',
												borderBottom: `1px solid ${ BORDER_COLOR }`,
											} }
										>
											Field name
										</th>
										<th
											style={ {
												textAlign: 'right',
												fontSize: '12px',
												fontWeight: 600,
												color: MUTED_COLOR,
												padding: '0 0 8px',
												borderBottom: `1px solid ${ BORDER_COLOR }`,
											} }
										>
											Capabilities
										</th>
									</tr>
								</thead>
								<tbody>
									{ selectedType.record_schema.map(
										( field ) => (
											<tr key={ field.path }>
												<td
													style={ {
														padding: '10px 0',
														fontSize: '13.5px',
														color: TEXT_COLOR,
														borderBottom: `1px solid ${ BORDER_COLOR }`,
													} }
												>
													{ field.label }
												</td>
												<td
													style={ {
														padding: '10px 0',
														borderBottom: `1px solid ${ BORDER_COLOR }`,
													} }
												>
													<div
														style={ {
															display: 'flex',
															gap: '6px',
															flexWrap: 'wrap',
															justifyContent: 'flex-end',
														} }
													>
														{ field.searchable && (
															<Tooltip
																text={
																	CAPABILITY_DESCRIPTIONS.searchable
																}
															>
																<span
																	style={
																		badgeStyle
																	}
																>
																	Searchable
																</span>
															</Tooltip>
														) }
														{ field.filterable && (
															<Tooltip
																text={
																	CAPABILITY_DESCRIPTIONS.filterable
																}
															>
																<span
																	style={
																		badgeStyle
																	}
																>
																	Filterable
																</span>
															</Tooltip>
														) }
														{ field.sortable && (
															<Tooltip
																text={
																	CAPABILITY_DESCRIPTIONS.sortable
																}
															>
																<span
																	style={
																		badgeStyle
																	}
																>
																	Sortable
																</span>
															</Tooltip>
														) }
													</div>
												</td>
											</tr>
										)
									) }
								</tbody>
							</table>
						) : (
							<p>No default record fields defined.</p>
						) }
					</section>

					{ selectedType.optional_providers?.length ? (
						<section>
							<h2
								style={ {
									margin: '0 0 4px',
									fontSize: '16px',
									color: TEXT_COLOR,
								} }
							>
								Fields from integrations
							</h2>
							<p
								style={ {
									margin: '0 0 8px',
									fontSize: '13px',
									color: MUTED_COLOR,
								} }
							>
								Tick the fields provided by integrations
								that you want to include in this
								collection.
							</p>
							<div
								style={ {
									display: 'flex',
									flexDirection: 'column',
									gap: '4px',
								} }
							>
								{ selectedType.optional_providers.map(
									( source ) => (
										<CheckboxControl
											key={ source.id }
											label={ source.label }
											checked={ values.optional_data_sources.includes(
												source.id
											) }
											onChange={ ( isChecked ) =>
												setValue(
													'optional_data_sources',
													isChecked
														? [
																...values.optional_data_sources,
																source.id,
														  ]
														: values.optional_data_sources.filter(
																(
																	slug
																) =>
																	slug !==
																	source.id
														  )
												)
											}
											help={ [
												source.plugin_name ||
													'Unknown',
												source.description,
											]
												.filter( Boolean )
												.join( ' — ' ) }
										/>
									)
								) }
							</div>
						</section>
					) : null }
				</div>
			);
		},
	}
);

export const previewStep = < TValues extends CollectionWizardValues >(
	types: CollectionType[]
): WizardStep< TValues > => (
	{
		id: 'preview',
		title: 'Preview the data',
		content: ( { values } ) => (
			<CollectionPreviewStep
				values={ values }
				selectedType={ getCollectionType(
					types,
					values.type_id
				) }
			/>
		),
	}
);

interface NewCollectionWizardProps {
	onCancel: () => void;
	onCreated: () => void;
}

export const NewCollectionWizard = ( {
	onCancel,
	onCreated,
}: NewCollectionWizardProps ) => {
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >(
		[]
	);
	const [ isLoading, setIsLoading ] = useState< boolean >( true );
	const [ loadError, setLoadError ] = useState( '' );

	useEffect( () => {
		let isMounted = true;

		setIsLoading( true );
		setLoadError( '' );

		apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
			path: '/intelligent-search/v1/collection-types',
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				const typeList = Array.isArray( response )
					? response
					: response?.data ?? [];
				setCollectionTypes( typeList );
			} )
			.catch( () => {
				if ( isMounted ) {
					setLoadError( 'Unable to load collection types.' );
				}
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [] );

	const initialValues = useMemo< CollectionWizardValues >( () => {
		const firstType = collectionTypes[ 0 ] ?? null;

		return {
			name: '',
			type_id: firstType?.type_id ?? '',
			settings: buildDefaultSettings( firstType ),
			optional_data_sources: [],
		};
	}, [ collectionTypes ] );

	// The collection flow lives here; each step is built by its own factory.
	const steps = useMemo< Array< WizardStep< CollectionWizardValues > > >(
		() => [
			detailsStep< CollectionWizardValues >(),
			typeStep< CollectionWizardValues >( collectionTypes ),
			fieldsStep< CollectionWizardValues >( collectionTypes ),
			previewStep< CollectionWizardValues >( collectionTypes ),
		],
		[ collectionTypes ]
	);

	const handleSubmit = async ( values: CollectionWizardValues ) => {
		await createCollection( values );
		onCreated();
	};

	if ( loadError ) {
		return (
			<div
				style={ {
					maxWidth: '680px',
					margin: '0 auto',
					padding: '24px',
				} }
			>
				<Notice status="error" isDismissible={ false }>
					{ loadError }
				</Notice>
				<div style={ { marginTop: '16px' } }>
					<Button variant="tertiary" onClick={ onCancel }>
						Cancel
					</Button>
				</div>
			</div>
		);
	}

	if ( ! isLoading && collectionTypes.length === 0 ) {
		return (
			<div
				style={ {
					maxWidth: '680px',
					margin: '0 auto',
					padding: '24px',
				} }
			>
				<Notice status="warning" isDismissible={ false }>
					No collection types are available.
				</Notice>
				<div style={ { marginTop: '16px' } }>
					<Button variant="tertiary" onClick={ onCancel }>
						Cancel
					</Button>
				</div>
			</div>
		);
	}

	return (
		<Wizard
			key={ isLoading ? 'loading' : 'ready' }
			steps={ isLoading ? [] : steps }
			initialValues={ isLoading ? EMPTY_VALUES : initialValues }
			isLoading={ isLoading }
			loadingContent={ <CollectionTypesSkeleton /> }
			onCancel={ onCancel }
			onSubmit={ handleSubmit }
			labels={ {
				submit: 'Create collection',
				submitting: 'Creating…',
			} }
		/>
	);
};
