import apiFetch from '@wordpress/api-fetch';
import { Button, Notice } from '@wordpress/components';
import { useNavigate } from '@wordpress/route';
import { useEffect, useState } from '@wordpress/element';

import { AdminPanel, AdminShell } from '../../components/admin-shell';
import {
	CollectionTypesSkeleton,
} from '../../components/new-collection-wizard';
import type { CollectionType } from '../../components/new-collection-wizard';
import { SetupWizard } from '../../components/setup-wizard';
import type { AlgoliaSettings } from '../../components/setup-wizard';

const EMPTY_SETTINGS: AlgoliaSettings = {
	application_id: '',
	search_key: '',
	write_key: '',
	analytics_key: '',
	analytics_region: '',
};

export const stage = () => {
	const navigate = useNavigate();
	const [ settings, setSettings ] = useState< AlgoliaSettings >(
		EMPTY_SETTINGS
	);
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >(
		[]
	);
	const [ isLoading, setIsLoading ] = useState( true );
	const [ loadError, setLoadError ] = useState( '' );

	useEffect( () => {
		let isMounted = true;

		setIsLoading( true );
		setLoadError( '' );

		Promise.all( [
			apiFetch< { data?: Partial< AlgoliaSettings > } >( {
				path: '/intelligent-search/v1/settings',
			} ),
			apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
				path: '/intelligent-search/v1/collection-types',
			} ),
		] )
			.then( ( [ settingsResponse, typesResponse ] ) => {
				if ( ! isMounted ) {
					return;
				}

				setSettings( {
					...EMPTY_SETTINGS,
					...( settingsResponse.data ?? {} ),
				} );

				const typeList = Array.isArray( typesResponse )
					? typesResponse
					: typesResponse?.data ?? [];
				setCollectionTypes( typeList );
			} )
			.catch( () => {
				if ( isMounted ) {
					setLoadError( 'Unable to load the setup data.' );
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

	const finishSetup = async ( target: string ) => {
		try {
			await apiFetch( {
				path: '/intelligent-search/v1/setup/complete',
				method: 'POST',
			} );
		} catch {
			// The collection has already been created or the user skipped;
			// do not trap them on the setup screen if this call fails.
		}

		navigate( { to: target } );
	};

	const panelStyle = {
		maxWidth: '680px',
		margin: '0 auto',
		padding: '32px',
	};

	return (
		<AdminShell
			section="dashboard"
			title="Setup"
			description="Get started with Intelligent Search."
		>
			<AdminPanel style={ { overflowY: 'auto' } }>
				{ isLoading && (
					<div style={ panelStyle }>
						<CollectionTypesSkeleton label="Loading setup" />
					</div>
				) }

				{ ! isLoading && loadError !== '' && (
					<div style={ panelStyle }>
						<Notice status="error" isDismissible={ false }>
							{ loadError }
						</Notice>
						<div style={ { marginTop: '16px' } }>
							<Button
								variant="secondary"
								onClick={ () => navigate( { to: '/' } ) }
							>
								Go to dashboard
							</Button>
						</div>
					</div>
				) }

				{ ! isLoading &&
					loadError === '' &&
					collectionTypes.length === 0 && (
						<div style={ panelStyle }>
							<Notice status="warning" isDismissible={ false }>
								No collection types are available. Return to
								the dashboard and try again.
							</Notice>
							<div style={ { marginTop: '16px' } }>
								<Button
									variant="secondary"
									onClick={ () =>
										navigate( { to: '/' } )
									}
								>
									Go to dashboard
								</Button>
							</div>
						</div>
					) }

				{ ! isLoading &&
					loadError === '' &&
					collectionTypes.length > 0 && (
						<SetupWizard
							settings={ settings }
							collectionTypes={ collectionTypes }
							onFinished={ () => finishSetup( '/collections' ) }
							onSkip={ () => finishSetup( '/' ) }
						/>
					) }
			</AdminPanel>
		</AdminShell>
	);
};

export default stage;
