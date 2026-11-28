import { DataForm } from '@wordpress/dataviews';
import type { Field } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	CheckboxControl,
	Dropdown,
	Icon,
	SelectControl,
	TextControl,
	Tooltip,
} from '@wordpress/components';
import { useEffect, useId, useMemo, useState } from '@wordpress/element';
import { check, chevronDown } from '@wordpress/icons';
import { Skeleton } from '@wordpress/ui';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import DataPreview from './DataPreview';
import type {
	PreviewRecord,
	PreviewRecordField,
} from './DataPreview';

interface CollectionTypeOption {
	value: string;
	label: string;
}

interface WizardFormData {
	name: string;
	type_id: string;
	settings: Record< string, string >;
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

interface CollectionType {
	type_id: string;
	label: string;
	description: string;
	long_description?: string;
	settings_schema?: CollectionTypeSetting[];
	record_schema?: PreviewRecordField[];
	optional_providers?: Array<{
		id: string;
		label: string;
		description?: string;
		plugin_name?: string;
	}>;
}

// WordPress admin/component design tokens. Values fall back to the default
// admin scheme so the wizard still looks right when a token is unavailable.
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

const STEPS = [
	{ id: 'details', title: 'Create a data collection' },
	{ id: 'collection-type', title: 'Choose a collection type' },
	{ id: 'fields', title: 'Choose record fields' },
	{ id: 'preview', title: 'Preview the data' },
] as const;

const STEP_INDEX = STEPS.reduce< Record< string, number > >(
	( indexes, step, index ) => ( { ...indexes, [ step.id ]: index } ),
	{}
);

const buildDefaultSettings = ( collectionType?: CollectionType | null ) => {
	const settings: Record< string, string > = {};

	( collectionType?.settings_schema ?? [] ).forEach( ( setting ) => {
		if ( typeof setting.default !== 'undefined' && setting.default !== null ) {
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

interface StepProgressProps {
	currentStep: number;
}

const StepProgress = ( { currentStep }: StepProgressProps ) => {
	const progressPercent = Math.round(
		( currentStep / ( STEPS.length - 1 ) ) * 100
	);

	return (
		<div
			role="progressbar"
			aria-valuemin={ 0 }
			aria-valuemax={ 100 }
			aria-valuenow={ progressPercent }
			aria-label="Wizard progress"
			style={ {
				width: '100%',
				height: '4px',
				background: BORDER_COLOR,
			} }
		>
			<div
				style={ {
					width: `${ progressPercent }%`,
					height: '100%',
					background: ACCENT_COLOR,
					transition: 'width 0.3s ease',
				} }
			/>
		</div>
	);
};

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

interface WizardFooterProps {
	currentStep: number;
	isSubmitting: boolean;
	onBack: () => void;
	onContinue: () => void;
	onSubmit: () => void;
}

const WizardFooter = ( {
	currentStep,
	isSubmitting,
	onBack,
	onContinue,
	onSubmit,
}: WizardFooterProps ) => {
	const isFirst = currentStep === 0;
	const isLast = currentStep === STEPS.length - 1;

	return (
		<div
			style={ {
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
				gap: '12px',
				marginTop: '32px',
			} }
		>
			<div style={ { display: 'flex', gap: '8px' } }>
				{ ! isFirst && (
					<Button variant="secondary" onClick={ onBack }>
						Back
					</Button>
				) }
			</div>
			<div style={ { display: 'flex', gap: '8px' } }>
				{ isLast ? (
					<Button
						variant="primary"
						onClick={ onSubmit }
						isBusy={ isSubmitting }
						disabled={ isSubmitting }
					>
						{ isSubmitting ? 'Creating…' : 'Create collection' }
					</Button>
				) : (
					<Button variant="primary" onClick={ onContinue }>
						Continue
					</Button>
				) }
			</div>
		</div>
	);
};

interface NewCollectionWizardProps {
	onCancel: () => void;
	onCreated: () => void;
}

export const NewCollectionWizard = ( {
	onCancel,
	onCreated,
}: NewCollectionWizardProps ) => {
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >( [] );
	const [ isLoading, setIsLoading ] = useState< boolean >( true );
	const [ isSubmitting, setIsSubmitting ] = useState< boolean >( false );
	const [ errorMessage, setErrorMessage ] = useState< string >( '' );
	const [ step, setStep ] = useState< number >( 0 );
	const [ previewRecords, setPreviewRecords ] = useState< PreviewRecord[] >( [] );
	const [ isPreviewLoading, setIsPreviewLoading ] =
		useState< boolean >( false );
	const [ previewError, setPreviewError ] = useState< string >( '' );
	const [ selectedOptionalDataSources, setSelectedOptionalDataSources ] =
		useState< string[] >( [] );
	const [ formData, setFormData ] = useState< WizardFormData >( {
		name: '',
		type_id: '',
		settings: {},
	} );

	useEffect( () => {
		let isMounted = true;

		apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
			path: '/intelligent-search/v1/collection-types',
		} )
			.then( ( response ) => {
				const typeList = Array.isArray( response )
					? response
					: response?.data ?? [];
				if ( ! isMounted ) {
					return;
				}

				setCollectionTypes( typeList );
				setFormData( ( previous ) => {
					const nextType = typeList[ 0 ]?.type_id ?? '';
					const nextSettings = buildDefaultSettings(
						typeList[ 0 ] ?? null
					);

					return {
						...previous,
						type_id:
							previous.type_id || nextType,
						settings: { ...previous.settings, ...nextSettings },
					};
				} );
			} )
			.catch( () => {
				if ( isMounted ) {
					setErrorMessage( 'Unable to load collection types.' );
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

	const selectedType = useMemo(
		() =>
			collectionTypes.find(
				( collectionType ) => collectionType.type_id === formData.type_id
			) ??
			collectionTypes[ 0 ] ??
			null,
		[ collectionTypes, formData.type_id ]
	);
	const previewSettingsKey = JSON.stringify( {
		settings: formData.settings,
		optionalDataSources: selectedOptionalDataSources,
	} );

	useEffect( () => {
		if ( ! selectedType ) {
			setPreviewRecords( [] );
			setIsPreviewLoading( false );
			return;
		}

		let isCurrentRequest = true;
		setPreviewRecords( [] );
		setIsPreviewLoading( true );
		setPreviewError( '' );
		const timeoutId = window.setTimeout( () => {
			apiFetch< { data?: PreviewRecord[] } >( {
				path: '/intelligent-search/v1/collections/preview',
				method: 'POST',
				data: {
					type_id: selectedType.type_id,
					settings: JSON.parse( previewSettingsKey ).settings,
					optional_data_sources: JSON.parse( previewSettingsKey )
						.optionalDataSources,
				},
			} )
				.then( ( response ) => {
					if ( isCurrentRequest ) {
						setPreviewRecords( response.data ?? [] );
					}
				} )
				.catch( ( error: unknown ) => {
					if ( isCurrentRequest ) {
						setPreviewError(
							error instanceof Error
								? error.message
								: 'Unable to load the collection preview.'
						);
						setPreviewRecords( [] );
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
	}, [ selectedType, previewSettingsKey ] );

	useEffect( () => {
		if ( ! selectedType ) {
			return;
		}
		setSelectedOptionalDataSources( [] );

		setFormData( ( previous ) => {
			const defaults = buildDefaultSettings( selectedType );
			const mergedSettings = { ...defaults, ...( previous.settings ?? {} ) };

			return {
				...previous,
				type_id: selectedType.type_id,
				settings: mergedSettings,
			};
		} );
	}, [ selectedType ] );

	const handleFieldChange = ( nextValue: Record< string, unknown > ) => {
		setFormData( ( previous ) => {
			const nextSettings = { ...( previous.settings ?? {} ) };
			for ( const [ key, value ] of Object.entries( nextValue ) ) {
				if ( key === 'name' || key === 'type_id' ) {
					continue;
				}
				nextSettings[ key ] =
					typeof value === 'string' ? value : String( value ?? '' );
			}

			return {
				...previous,
				...nextValue,
				settings: nextSettings,
			};
		} );
	};

	const handleTypeChange = ( typeId: string ) => {
		setFormData( ( previous ) => ( { ...previous, type_id: typeId } ) );
	};

	const handleSettingChange = ( key: string, value: string ) => {
		setFormData( ( previous ) => ( {
			...previous,
			settings: { ...( previous.settings ?? {} ), [ key ]: value },
		} ) );
	};

	const getNameError = (): string | null => {
		if ( ! formData.name.trim() ) {
			return 'Please enter a collection name.';
		}

		return null;
	};

	const getCollectionTypeError = (): string | null => {
		const typeId = formData.type_id;
		const requiredSettingKeys = ( selectedType?.settings_schema ?? [] )
			.filter( ( setting ) => setting.required )
			.map( ( setting ) => setting.key );
		const missingRequiredValue = requiredSettingKeys.find(
			( key ) => ! String( formData.settings?.[ key ] ?? '' ).trim()
		);

		if ( ! typeId || missingRequiredValue ) {
			return 'Please select a collection type and complete all required settings.';
		}

		return null;
	};

	const handleContinue = () => {
		if ( step === STEP_INDEX.details ) {
			const error = getNameError();
			if ( error ) {
				setErrorMessage( error );
				return;
			}
		}

		if ( step === STEP_INDEX[ 'collection-type' ] ) {
			const error = getCollectionTypeError();
			if ( error ) {
				setErrorMessage( error );
				return;
			}
		}

		setErrorMessage( '' );
		setStep( ( current ) => Math.min( current + 1, STEPS.length - 1 ) );
	};

	const handleBack = () => {
		setErrorMessage( '' );
		setStep( ( current ) => Math.max( current - 1, 0 ) );
	};

	const submitCollection = async () => {
		const nameError = getNameError();
		if ( nameError ) {
			setErrorMessage( nameError );
			setStep( STEP_INDEX.details );
			return;
		}

		const typeError = getCollectionTypeError();
		if ( typeError ) {
			setErrorMessage( typeError );
			setStep( STEP_INDEX[ 'collection-type' ] );
			return;
		}

		setErrorMessage( '' );
		setIsSubmitting( true );

		try {
			await apiFetch( {
				path: '/intelligent-search/v1/collections/',
				method: 'POST',
				data: {
					name: formData.name.trim(),
					type_id: formData.type_id,
					settings: formData.settings,
					optional_data_sources: selectedOptionalDataSources,
				},
			} );

			onCreated();
		} catch ( error ) {
			const message =
				error instanceof Error
					? error.message
					: 'Unable to create the data collection.';
			setErrorMessage( message );
		} finally {
			setIsSubmitting( false );
		}
	};

	const detailsFieldDefinitions: Field< WizardFormData >[] = [
		{
			id: 'name',
			type: 'text',
			label: 'Collection Name',
			description: 'A name to identify this collection in the dashboard.',
			isValid: { required: true },
			placeholder: 'My collection',
		},
	];

	const detailsFormConfig = {
		type: 'regular' as const,
		fields: detailsFieldDefinitions.map( ( field ) => field.id ),
	};

	const collectionSummary = useMemo( () => {
		if ( ! selectedType ) {
			return [];
		}

		return [
			{ label: 'Name', value: formData.name.trim() || '—' },
			{ label: 'Type', value: selectedType.label },
		];
	}, [ selectedType, formData.name ] );

	if ( isLoading ) {
		return (
			<div
				role="status"
				aria-label="Loading collection types"
				style={ { padding: '48px 0', maxWidth: '720px' } }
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
	}

	return (
		<>
			<StepProgress currentStep={ step } />

			<div
				style={ {
					display: 'flex',
					justifyContent: 'flex-end',
					padding: '16px 24px 0',
				} }
			>
				<Button variant="tertiary" onClick={ onCancel }>
					Cancel
				</Button>
			</div>

			<div
				style={ {
					maxWidth: '680px',
					margin: '0 auto',
					padding: '24px 24px 64px',
				} }
			>
				<header style={ { textAlign: 'center', marginBottom: '48px' } }>
					<h1
						style={ {
							margin: 0,
							color: TEXT_COLOR,
							fontSize: '26px',
							fontWeight: 600,
						} }
					>
						{ STEPS[ step ].title }
					</h1>
					{ step === STEP_INDEX.details && (
						<p
							style={ {
								margin: '8px 0 0',
								fontSize: '14px',
								color: MUTED_COLOR,
							} }
						>
							Start by giving it a memorable name.
						</p>
					) }
				</header>

				<div>
					{ errorMessage && (
						<div
							className="notice notice-error"
							style={ { marginBottom: '24px' } }
						>
							<p>{ errorMessage }</p>
						</div>
					) }
	
					{ step === STEP_INDEX.details && (
						<div>
							<DataForm
								data={ formData }
								fields={ detailsFieldDefinitions }
								form={ detailsFormConfig }
								onChange={ handleFieldChange }
							/>
						</div>
					) }
	
					{ step === STEP_INDEX[ 'collection-type' ] && (
						<div>
							<CollectionTypeSelect
								types={ collectionTypes }
								value={ formData.type_id }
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
	
							{ ( selectedType?.settings_schema ?? [] ).length > 0 && (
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
										{ ( selectedType?.settings_schema ?? [] ).map(
											( setting ) => {
												const value =
													formData.settings?.[ setting.key ] ??
													'';
												const isSelect =
													setting.type === 'select' &&
													Array.isArray( setting.options );

												return isSelect ? (
													<SelectControl
														key={ setting.key }
														label={ setting.label }
														help={ setting.description }
														value={ value }
														options={ (
															setting.options ?? []
														).map( ( option ) => ( {
															value: String( option.value ),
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
											}
										) }
									</div>
								</section>
							) }
						</div>
					) }
	
					{ step === STEP_INDEX.fields && (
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
								{ selectedType?.record_schema?.length ? (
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
																		text={ CAPABILITY_DESCRIPTIONS.searchable }
																	>
																		<span style={ badgeStyle }>
																			Searchable
																		</span>
																	</Tooltip>
																) }
																{ field.filterable && (
																	<Tooltip
																		text={ CAPABILITY_DESCRIPTIONS.filterable }
																	>
																		<span style={ badgeStyle }>
																			Filterable
																		</span>
																	</Tooltip>
																) }
																{ field.sortable && (
																	<Tooltip
																		text={ CAPABILITY_DESCRIPTIONS.sortable }
																	>
																		<span style={ badgeStyle }>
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
	
							{ selectedType?.optional_providers?.length ? (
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
													checked={ selectedOptionalDataSources.includes(
														source.id
													) }
													onChange={ ( isChecked ) =>
														setSelectedOptionalDataSources(
															( current ) =>
																isChecked
																	? [
																			...current,
																			source.id,
																	  ]
																	: current.filter(
																			( slug ) =>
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
					) }
	
					{ step === STEP_INDEX.preview && (
						<DataPreview
							records={ previewRecords }
							isLoading={ isPreviewLoading }
							errorMessage={ previewError }
							recordSchema={ selectedType?.record_schema ?? [] }
							summary={ collectionSummary }
						/>
					) }

					<WizardFooter
						currentStep={ step }
						isSubmitting={ isSubmitting }
						onBack={ handleBack }
						onContinue={ handleContinue }
						onSubmit={ submitCollection }
					/>
				</div>
			</div>
		</>
	);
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
