import { DataForm } from '@wordpress/dataviews';
import type { Field } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import { Button } from '@wordpress/components';
import { Skeleton } from '@wordpress/ui';
import { useEffect, useState } from '@wordpress/element';

import { AdminPanel, AdminShell } from '../../components/admin-shell';

interface SettingsData {
	application_id: string;
	search_key: string;
	write_key: string;
	analytics_key: string;
	analytics_region: string;
}

// WordPress admin/component design tokens.
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';

const fields: Field< SettingsData >[] = [
	{
		id: 'application_id',
		type: 'text',
		label: 'Application ID',
		description: 'The Algolia application ID.',
		placeholder: 'XXXXXXXXXX',
	},
	{
		id: 'search_key',
		type: 'text',
		label: 'Search-only API key',
		description:
			'Public search key used by the front-end blocks. It can only read results.',
	},
	{
		id: 'write_key',
		type: 'password',
		label: 'Write API key',
		description:
			'Secret admin key used to index collections and check sync status. Never exposed to visitors.',
	},
	{
		id: 'analytics_key',
		type: 'password',
		label: 'Analytics API key',
		description:
			'Secret key with the analytics ACL used to show collection analytics. Falls back to the write key when empty.',
	},
	{
		id: 'analytics_region',
		type: 'text',
		label: 'Analytics region',
		description: 'Use “us” or “de”. Leave empty for the default US endpoint.',
		placeholder: 'us',
	},
];

const form = {
	type: 'regular' as const,
	fields: fields.map( ( field ) => field.id ),
};

const EMPTY_SETTINGS: SettingsData = {
	application_id: '',
	search_key: '',
	write_key: '',
	analytics_key: '',
	analytics_region: '',
};

interface Notice {
	type: 'success' | 'error';
	message: string;
}

export const stage = () => {
	const [ data, setData ] = useState< SettingsData >( EMPTY_SETTINGS );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ isSaving, setIsSaving ] = useState( false );
	const [ notice, setNotice ] = useState< Notice | null >( null );

	useEffect( () => {
		let isMounted = true;

		apiFetch< { data?: Partial< SettingsData > } >( {
			path: '/intelligent-search/v1/settings',
		} )
			.then( ( response ) => {
				if ( isMounted ) {
					setData( { ...EMPTY_SETTINGS, ...( response.data ?? {} ) } );
				}
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setNotice( {
						type: 'error',
						message:
							error instanceof Error
								? error.message
								: 'Unable to load settings.',
					} );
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

	const handleSave = () => {
		setIsSaving( true );
		setNotice( null );

		apiFetch< { message?: string } >( {
			path: '/intelligent-search/v1/settings',
			method: 'POST',
			data,
		} )
			.then( ( response ) => {
				setNotice( {
					type: 'success',
					message: response?.message ?? 'Settings saved.',
				} );
			} )
			.catch( ( error: unknown ) => {
				setNotice( {
					type: 'error',
					message:
						error instanceof Error
							? error.message
							: 'Unable to save settings.',
				} );
			} )
			.finally( () => {
				setIsSaving( false );
			} );
	};

	if ( isLoading ) {
		return (
			<AdminShell
				section="settings"
				title="Settings"
				description="Add the Algolia credentials used to index and search your collections."
			>
				<AdminPanel>
					<div
						role="status"
						aria-label="Loading settings"
						style={ { padding: '32px', maxWidth: '720px' } }
					>
						{ [ 0, 1, 2, 3, 4, 5 ].map( ( index ) => (
							<div
								key={ index }
								style={ { marginBottom: '20px' } }
							>
								<Skeleton
									style={ {
										height: 12,
										width: '25%',
										marginBottom: '8px',
									} }
								/>
								<Skeleton
									style={ { height: 36, width: '100%' } }
								/>
							</div>
						) ) }
					</div>
				</AdminPanel>
			</AdminShell>
		);
	}

	return (
		<AdminShell
			section="settings"
			title="Settings"
			description="Add the Algolia credentials used to index and search your collections."
		>
			<AdminPanel style={ { overflowY: 'auto' } }>
				<div
					style={ {
						boxSizing: 'border-box',
						width: '100%',
						maxWidth: '680px',
						margin: '0 auto',
						padding: '32px',
					} }
				>
					{ notice && (
						<div
							className={
								notice.type === 'success'
									? 'notice notice-success'
									: 'notice notice-error'
							}
							style={ { margin: '0 0 24px' } }
						>
							<p>{ notice.message }</p>
						</div>
					) }

					<section
						style={ {
							padding: '20px',
							border: `1px solid ${ BORDER_COLOR }`,
							borderRadius: '8px',
						} }
					>
						<DataForm
							data={ data }
							fields={ fields }
							form={ form }
							onChange={ ( nextValue ) =>
								setData( ( previous ) => ( {
									...previous,
									...nextValue,
								} ) )
							}
						/>
					</section>

					<div
						style={ {
							display: 'flex',
							justifyContent: 'flex-end',
							marginTop: '24px',
						} }
					>
						<Button
							variant="primary"
							onClick={ handleSave }
							isBusy={ isSaving }
							disabled={ isSaving }
						>
							{ isSaving ? 'Saving…' : 'Save settings' }
						</Button>
					</div>
				</div>
			</AdminPanel>
		</AdminShell>
	);
};
