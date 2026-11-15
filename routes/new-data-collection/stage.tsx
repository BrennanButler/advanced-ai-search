import { DataForm } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { useNavigate } from '@wordpress/route';
import type { FormEvent } from 'react';

interface BlueprintOption {
	value: string;
	label: string;
}

interface BlueprintSetting {
	key: string;
	label: string;
	type: string;
	description?: string;
	default?: string | number;
	required?: boolean;
	options?: BlueprintOption[];
}

interface Blueprint {
	slug: string;
	name: string;
	description: string;
	settings_schema?: BlueprintSetting[];
	data_sources?: Array<{ slug: string; name: string }>;
	optional_data_sources?: Array<{
		slug: string;
		name: string;
		description?: string;
		plugin_name?: string;
	}>;
}

interface PreviewRecord {
	objectID?: string;
	wp_id?: number;
	[key: string]: unknown;
}

const buildDefaultSettings = ( blueprint?: Blueprint | null ) => {
	const settings: Record< string, string > = {};

	( blueprint?.settings_schema ?? [] ).forEach( ( setting ) => {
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
	const [ blueprints, setBlueprints ] = useState< Blueprint[] >( [] );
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
		collection_name: string;
		blueprint_slug: string;
		settings: Record< string, string >;
	} >( {
		collection_name: '',
		blueprint_slug: '',
		settings: {},
	} );

	useEffect( () => {
		let isMounted = true;

		apiFetch( { path: '/wp-intelligent-data/v1/data-collections/blueprints' } )
			.then( ( response: { data?: Blueprint[] } | Blueprint[] ) => {
				const blueprintList = Array.isArray( response )
					? response
					: response?.data ?? [];
				if ( ! isMounted ) {
					return;
				}

				setBlueprints( blueprintList );
				setFormData( ( previous ) => {
					const nextBlueprint = blueprintList[ 0 ]?.slug ?? '';
					const nextSettings = buildDefaultSettings(
						blueprintList[ 0 ] ?? null
					);

					return {
						...previous,
						blueprint_slug:
							previous.blueprint_slug || nextBlueprint,
						settings: { ...previous.settings, ...nextSettings },
					};
				} );
			} )
			.catch( () => {
				if ( isMounted ) {
					setErrorMessage( 'Unable to load collection blueprints.' );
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

	const selectedBlueprint = useMemo(
		() =>
			blueprints.find(
				( blueprint ) => blueprint.slug === formData.blueprint_slug
			) ??
			blueprints[ 0 ] ??
			null,
		[ blueprints, formData.blueprint_slug ]
	);
	const previewSettingsKey = JSON.stringify( {
		settings: formData.settings,
		optionalDataSources: selectedOptionalDataSources,
	} );

	useEffect( () => {
		if ( ! selectedBlueprint ) {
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
				path: '/wp-intelligent-data/v1/data-collections/preview',
				method: 'POST',
				data: {
					collection_blueprint: selectedBlueprint.slug,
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
	}, [ selectedBlueprint, previewSettingsKey ] );

	useEffect( () => {
		if ( ! selectedBlueprint ) {
			return;
		}
		setSelectedOptionalDataSources( [] );

		setFormData( ( previous ) => {
			const defaults = buildDefaultSettings( selectedBlueprint );
			const mergedSettings = { ...defaults, ...( previous.settings ?? {} ) };

			return {
				...previous,
				blueprint_slug: selectedBlueprint.slug,
				settings: mergedSettings,
			};
		} );
	}, [ selectedBlueprint ] );

	const dynamicFields = useMemo( () => {
		if (
			! selectedBlueprint ||
			! Array.isArray( selectedBlueprint.settings_schema )
		) {
			return [];
		}

		return selectedBlueprint.settings_schema.map( ( setting ) => {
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
	}, [ selectedBlueprint ] );

	const handleFieldChange = ( nextValue: Record< string, unknown > ) => {
		setFormData( ( previous ) => {
			const nextSettings = { ...( previous.settings ?? {} ) };
			for ( const [ key, value ] of Object.entries( nextValue ) ) {
				if ( key === 'collection_name' || key === 'blueprint_slug' ) {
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

		const collectionName = formData.collection_name.trim();
		const blueprintSlug = formData.blueprint_slug;
		const requiredSettingKeys = ( selectedBlueprint?.settings_schema ?? [] )
			.filter( ( setting ) => setting.required )
			.map( ( setting ) => setting.key );
		const missingRequiredValue = requiredSettingKeys.find(
			( key ) => ! String( formData.settings?.[ key ] ?? '' ).trim()
		);

		if ( ! collectionName || ! blueprintSlug || missingRequiredValue ) {
			setErrorMessage(
				'Please complete the collection name and all required blueprint settings.'
			);
			return;
		}

		setIsSubmitting( true );

		try {
			await apiFetch( {
				path: '/wp-intelligent-data/v1/data-collections/',
				method: 'POST',
				data: {
					collection_name: collectionName,
					collection_blueprint: blueprintSlug,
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
			id: 'collection_name',
			type: 'text',
			label: 'Collection Name',
			required: true,
			placeholder: 'My collection',
		},
		{
			id: 'blueprint_slug',
			type: 'select',
			label: 'Blueprint',
			required: true,
			elements: blueprints.map( ( blueprint ) => ( {
				value: blueprint.slug,
				label: blueprint.name,
			} ) ),
		},
		...dynamicFields,
	];

	const formConfig = {
		type: 'regular' as const,
		fields: fieldDefinitions.map( ( field ) => field.id ),
	};

	if ( isLoading ) {
		return <p>Loading collection options…</p>;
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
						aria-labelledby="data-sources-heading"
						style={ { marginTop: '24px' } }
					>
						<h3 id="data-sources-heading">Data sources</h3>
						{ selectedBlueprint?.data_sources?.length ? (
							<ul>
								{ selectedBlueprint.data_sources.map(
									( source ) => (
										<li key={ source.slug }>
											{ source.name }
										</li>
									)
								) }
							</ul>
						) : (
							<p>No data sources registered.</p>
						) }
						<fieldset style={ { marginTop: '20px' } }>
							<legend>Optional data sources</legend>
							{ selectedBlueprint?.optional_data_sources
								?.length ? (
								selectedBlueprint.optional_data_sources.map(
									( source ) => (
										<label
											key={ source.slug }
											style={ {
												display: 'block',
												marginTop: '8px',
											} }
										>
											<input
												type="checkbox"
												checked={ selectedOptionalDataSources.includes(
													source.slug
												) }
												onChange={ ( event ) => {
													setSelectedOptionalDataSources(
														( current ) =>
															event.target.checked
																? [
																		...current,
																		source.slug,
																  ]
																: current.filter(
																		( slug ) =>
																			slug !==
																			source.slug
																  )
													);
												} }
											/>{ ' ' }
											<strong>{ source.name }</strong>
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
									No optional integrations are registered for
									this blueprint.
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
						<p role="status">Loading preview records…</p>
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
