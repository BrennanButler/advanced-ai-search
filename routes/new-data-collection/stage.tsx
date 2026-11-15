import { DataForm } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import { Spinner } from '@wordpress/components';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { useNavigate } from '@wordpress/route';
import type { FormEvent } from 'react';

interface CollectionTypeOption {
	value: string;
	label: string;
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
	settings_schema?: CollectionTypeSetting[];
	record_schema?: Array<{
		path: string;
		label: string;
		type: string;
		searchable: boolean;
		filterable: boolean;
		sortable: boolean;
	}>;
	optional_providers?: Array<{
		id: string;
		label: string;
		description?: string;
		plugin_name?: string;
	}>;
}

interface PreviewRecord {
	objectID?: string;
	wp_id?: number;
	[key: string]: unknown;
}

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

export const stage = () => {
	const navigate = useNavigate();
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >( [] );
	const [ isLoading, setIsLoading ] = useState< boolean >( true );
	const [ isSubmitting, setIsSubmitting ] = useState< boolean >( false );
	const [ errorMessage, setErrorMessage ] = useState< string >( '' );
	const [ previewRecords, setPreviewRecords ] = useState< PreviewRecord[] >( [] );
	const [ isPreviewLoading, setIsPreviewLoading ] =
		useState< boolean >( false );
	const [ previewError, setPreviewError ] = useState< string >( '' );
	const [ selectedOptionalDataSources, setSelectedOptionalDataSources ] =
		useState< string[] >( [] );
	const [ formData, setFormData ] = useState< {
		name: string;
		type_id: string;
		settings: Record< string, string >;
	} >( {
		name: '',
		type_id: '',
		settings: {},
	} );

	useEffect( () => {
		let isMounted = true;

		apiFetch( { path: '/advanced-ai-search/v1/collection-types' } )
			.then( ( response: { data?: CollectionType[] } | CollectionType[] ) => {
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
				path: '/advanced-ai-search/v1/collections/preview',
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

	const dynamicFields = useMemo( () => {
		if (
			! selectedType ||
			! Array.isArray( selectedType.settings_schema )
		) {
			return [];
		}

		return selectedType.settings_schema.map( ( setting ) => {
			const isSelect =
				setting.type === 'select' && Array.isArray( setting.options );

			const field = {
				id: setting.key,
				type: 'text',
				label: setting.label,
				description: setting.description ?? '',
				required: Boolean( setting.required ),
				...( isSelect
					? {
							Edit: 'select' as const,
							elements: setting.options.map( ( option ) => ( {
								value: String( option.value ),
								label: option.label,
							} ) ),
					  }
					: {} ),
				getValue: ( {
					item,
				}: {
					item: { settings?: Record< string, string > };
				} ) => {
					const value = item?.settings?.[ setting.key ];
					if (
						typeof value !== 'undefined' &&
						value !== null &&
						value !== ''
					) {
						return value;
					}
					return typeof setting.default !== 'undefined' &&
						setting.default !== null
						? String( setting.default )
						: '';
				},
			};

			return field;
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

	const handleSubmit = async ( event: FormEvent< HTMLFormElement > ) => {
		event.preventDefault();
		setErrorMessage( '' );

		const collectionName = formData.name.trim();
		const typeId = formData.type_id;
		const requiredSettingKeys = ( selectedType?.settings_schema ?? [] )
			.filter( ( setting ) => setting.required )
			.map( ( setting ) => setting.key );
		const missingRequiredValue = requiredSettingKeys.find(
			( key ) => ! String( formData.settings?.[ key ] ?? '' ).trim()
		);

		if ( ! collectionName || ! typeId || missingRequiredValue ) {
			setErrorMessage(
				'Please complete the collection name and all required settings.'
			);
			return;
		}

		setIsSubmitting( true );

		try {
			await apiFetch( {
				path: '/advanced-ai-search/v1/collections/',
				method: 'POST',
				data: {
					name: collectionName,
					type_id: typeId,
					settings: formData.settings,
					optional_data_sources: selectedOptionalDataSources,
				},
			} );

			navigate( { to: '/' } );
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

	const fieldDefinitions = [
		{
			id: 'name',
			type: 'text',
			label: 'Collection Name',
			required: true,
			placeholder: 'My collection',
		},
		{
			id: 'type_id',
			type: 'select',
			label: 'Collection type',
			required: true,
			elements: collectionTypes.map( ( collectionType ) => ( {
				value: collectionType.type_id,
				label: collectionType.label,
			} ) ),
		},
		...dynamicFields,
	];

	const formConfig = {
		type: 'regular' as const,
		fields: fieldDefinitions.map( ( field ) => field.id ),
	};

	if ( isLoading ) {
		return (
			<div
				className="advanced-ai-search-loading"
				style={ {
					display: 'flex',
					alignItems: 'center',
					gap: '8px',
					padding: '24px',
				} }
			>
				<Spinner />
				<span>Loading collection types…</span>
			</div>
		);
	}

	return (
		<div
			style={ {
				maxWidth: '1280px',
				display: 'grid',
				gridTemplateColumns:
					'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
				gap: '24px',
				alignItems: 'start',
			} }
		>
			<form onSubmit={ handleSubmit }>
				<div className="card" style={ { padding: '20px' } }>
					<h2 style={ { marginTop: 0 } }>
						Create a data collection
					</h2>
					{ errorMessage && (
						<div
							className="notice notice-error"
							style={ { marginBottom: '16px' } }
						>
							<p>{ errorMessage }</p>
						</div>
					) }
					<DataForm
						data={ formData }
						fields={ fieldDefinitions }
						form={ formConfig }
						onChange={ handleFieldChange }
					/>
					<section
						aria-labelledby="record-fields-heading"
						style={ { marginTop: '24px' } }
					>
						<h3 id="record-fields-heading">Record fields</h3>
						{ selectedType?.record_schema?.length ? (
							<ul>
								{ selectedType.record_schema.map(
									( field ) => (
										<li key={ field.path }>
											{ field.label }
										</li>
									)
								) }
							</ul>
						) : (
							<p>No record fields defined.</p>
						) }
						<fieldset style={ { marginTop: '20px' } }>
							<legend>Optional providers</legend>
							{ selectedType?.optional_providers
								?.length ? (
								selectedType.optional_providers.map(
									( source ) => (
										<label
											key={ source.id }
											style={ {
												display: 'block',
												marginTop: '8px',
											} }
										>
											<input
												type="checkbox"
												checked={ selectedOptionalDataSources.includes(
													source.id
												) }
												onChange={ ( event ) => {
													setSelectedOptionalDataSources(
														( current ) =>
															event.target.checked
																? [
																		...current,
																		source.id,
																  ]
																: current.filter(
																		( slug ) =>
																			slug !==
																			source.id
																  )
													);
												} }
											/>{ ' ' }
											<strong>{ source.label }</strong>
											<span>
												{ ' ' }
												from{ ' ' }
												{ source.plugin_name ||
													'Unknown' }
											</span>
											{ source.description && (
												<span>
													{ ' ' }
													{ source.description }
												</span>
											) }
										</label>
									)
								)
							) : (
								<p>
									No optional providers are registered for
									this collectionType.
								</p>
							) }
						</fieldset>
					</section>
					<div style={ { marginTop: '24px' } }>
						<button
							type="submit"
							className="button button-primary"
							disabled={ isSubmitting }
						>
							{ isSubmitting
								? 'Creating…'
								: 'Create Data Collection' }
						</button>
					</div>
				</div>
			</form>
			<aside
				className="card"
				style={ {
					position: 'sticky',
					top: '48px',
					alignSelf: 'start',
					maxHeight: 'calc(100vh - 64px)',
					overflow: 'auto',
					padding: '20px',
				} }
			>
				<section aria-labelledby="collection-preview-heading">
					<h3
						id="collection-preview-heading"
						style={ { marginTop: 0 } }
					>
						Data preview
					</h3>
					<p>Sample records in their final indexed format.</p>
					{ isPreviewLoading && (
						<div
							role="status"
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
							} }
						>
							<Spinner />
							<span>Loading preview records…</span>
						</div>
					) }
					{ ! isPreviewLoading && previewError && (
						<div className="notice notice-error">
							<p>{ previewError }</p>
						</div>
					) }
					{ ! isPreviewLoading &&
						! previewError &&
						previewRecords.length === 0 && (
							<p>No records found for this collection.</p>
						) }
					{ ! isPreviewLoading &&
						previewRecords.map( ( record, index ) => (
							<article
								key={ record.objectID ?? record.wp_id ?? index }
								style={ {
									borderTop: '1px solid #dcdcde',
									padding: '16px 0',
								} }
							>
								<h4 style={ { marginTop: 0 } }>
									Record { index + 1 }
								</h4>
								<pre
									style={ {
										margin: 0,
										maxHeight: '320px',
										overflow: 'auto',
										whiteSpace: 'pre-wrap',
										overflowWrap: 'anywhere',
									} }
								>
									{ JSON.stringify( record, null, 2 ) }
								</pre>
							</article>
						) ) }
				</section>
			</aside>
		</div>
	);
};
