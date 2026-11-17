import { DataForm } from '@wordpress/dataviews';
import type { Field } from '@wordpress/dataviews';
import apiFetch from '@wordpress/api-fetch';
import { Button, Spinner } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';

import { PreviewIcon } from '../../components/preview-icons';

interface SettingsData {
	application_id: string;
	search_key: string;
	write_key: string;
}

// WordPress admin/component design tokens.
const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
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
];

const form = {
	type: 'regular' as const,
	fields: fields.map( ( field ) => field.id ),
};

const EMPTY_SETTINGS: SettingsData = {
	application_id: '',
	search_key: '',
	write_key: '',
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
			path: '/advanced-ai-search/v1/settings',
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
			path: '/advanced-ai-search/v1/settings',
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
			<div
				className="advanced-ai-search-loading"
				style={ {
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: '8px',
					padding: '48px',
				} }
			>
				<Spinner />
				<span>Loading settings…</span>
			</div>
		);
	}

	return (
		<div
			style={ {
				maxWidth: '680px',
				margin: '0 auto',
				padding: '32px 24px 64px',
			} }
		>
			<header style={ { marginBottom: '32px' } }>
				<h1
					style={ {
						display: 'flex',
						alignItems: 'center',
						gap: '10px',
						margin: 0,
						fontSize: '26px',
						fontWeight: 600,
						color: TEXT_COLOR,
					} }
				>
					<PreviewIcon
						name="settings"
						size={ 24 }
						style={ { color: ACCENT_COLOR } }
					/>
					<span>Settings</span>
				</h1>
				<p
					style={ {
						margin: '8px 0 0',
						fontSize: '14px',
						color: MUTED_COLOR,
					} }
				>
					Add the Algolia credentials used to index and search your
					collections.
				</p>
			</header>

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
	);
};
