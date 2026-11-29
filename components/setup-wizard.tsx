import apiFetch from '@wordpress/api-fetch';
import { Icon, TextControl } from '@wordpress/components';
import { useCallback, useMemo, useState } from '@wordpress/element';
import { check } from '@wordpress/icons';
import { Wizard } from 'wordpress-wizard';
import type { WizardStep } from 'wordpress-wizard';
import 'wordpress-wizard/style.css';
import type { ReactNode } from 'react';

import {
	buildDefaultSettings,
	createCollection,
	detailsStep,
	fieldsStep,
	getErrorText,
	previewStep,
	typeStep,
} from './new-collection-wizard';
import type {
	CollectionType,
	CollectionWizardValues,
} from './new-collection-wizard';

// WordPress admin/component design tokens.
const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';
const SUCCESS_TEXT = '#006b1b';
const SUCCESS_BORDER = '#b8e6bf';
const SUCCESS_BACKGROUND = '#edfaef';

const paragraphStyle = {
	margin: 0,
	fontSize: '14px',
	lineHeight: 1.65,
	color: TEXT_COLOR,
};

const mutedStyle = {
	margin: 0,
	fontSize: '13px',
	lineHeight: 1.55,
	color: MUTED_COLOR,
};

export interface AlgoliaSettings {
	application_id: string;
	search_key: string;
	write_key: string;
	analytics_key: string;
	analytics_region: string;
}

interface SetupValues extends CollectionWizardValues, AlgoliaSettings {}

type SetupSetValue = < K extends keyof SetupValues >(
	key: K,
	value: SetupValues[ K ]
) => void;

interface SetupWizardProps {
	settings: AlgoliaSettings;
	collectionTypes: CollectionType[];
	onFinished: () => void | Promise< void >;
	onSkip: () => void | Promise< void >;
}

const FeatureGrid = ( { children }: { children: ReactNode } ) => (
	<div
		style={ {
			display: 'grid',
			gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
			gap: '12px',
		} }
	>
		{ children }
	</div>
);

const Feature = ( {
	title,
	children,
}: {
	title: string;
	children: ReactNode;
} ) => (
	<div
		style={ {
			padding: '16px',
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
			{ title }
		</h3>
		<p
			style={ {
				margin: 0,
				fontSize: '13px',
				lineHeight: 1.55,
				color: MUTED_COLOR,
			} }
		>
			{ children }
		</p>
	</div>
);

const Flow = ( { children }: { children: ReactNode } ) => (
	<div
		style={ {
			display: 'flex',
			alignItems: 'center',
			flexWrap: 'wrap',
			gap: '8px',
			margin: '20px 0',
		} }
	>
		{ children }
	</div>
);

const FlowItem = ( { children }: { children: ReactNode } ) => (
	<span
		style={ {
			display: 'inline-flex',
			alignItems: 'center',
			padding: '8px 14px',
			border: `1px solid ${ BORDER_COLOR }`,
			borderRadius: '999px',
			background: '#fff',
			fontSize: '12.5px',
			fontWeight: 600,
			color: TEXT_COLOR,
		} }
	>
		{ children }
	</span>
);

const FlowArrow = () => (
	<span aria-hidden="true" style={ { color: MUTED_COLOR, fontSize: '16px' } }>
		→
	</span>
);

const WelcomeContent = () => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: '16px' } }>
		<p style={ paragraphStyle }>
			Intelligent Search adds fast, relevant search to your WordPress
			content. Instead of relying on the database’s basic search, it
			builds a dedicated search index that supports instant results,
			typo tolerance and faceted filtering.
		</p>

		<FeatureGrid>
			<Feature title="Instant results">
				Autocomplete and search-as-you-type results for visitors.
			</Feature>
			<Feature title="Facets and filters">
				Let visitors narrow results by category, tag, author, price and
				more.
			</Feature>
			<Feature title="Ranking control">
				Choose which fields matter and how matching results are ordered.
			</Feature>
			<Feature title="Works with your content">
				Blog posts, products and fields supplied by other plugins.
			</Feature>
		</FeatureGrid>

		<p style={ mutedStyle }>
			This setup takes a few minutes. You can skip it and return later
			from the Setup menu.
		</p>
	</div>
);

const CollectionsContent = () => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: '16px' } }>
		<p style={ paragraphStyle }>
			A collection is a searchable set of records. Each collection has its
			own Algolia index, searchable fields, facets and ranking. Create one
			collection for blog posts, another for products, or separate
			collections for different audiences.
		</p>

		<Flow>
			<FlowItem>Content</FlowItem>
			<FlowArrow />
			<FlowItem>Collection</FlowItem>
			<FlowArrow />
			<FlowItem>Algolia index</FlowItem>
			<FlowArrow />
			<FlowItem>Search</FlowItem>
		</Flow>

		<FeatureGrid>
			<Feature title="One per content set">
				Keep unrelated content in separate collections with their own
				search behavior.
			</Feature>
			<Feature title="Independent settings">
				Tune searchable fields, facets and ranking for each collection.
			</Feature>
			<Feature title="Preview and sync">
				Preview real records before syncing them to Algolia.
			</Feature>
		</FeatureGrid>
	</div>
);

const DataContent = () => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: '16px' } }>
		<p style={ paragraphStyle }>
			Each collection turns your content into records. A record is a
			document made of fields, and data services add useful derived values
			to those fields.
		</p>

		<FeatureGrid>
			<Feature title="Core data">
				Title, URL, excerpt, author, dates, status, categories and tags.
			</Feature>
			<Feature title="Data services">
				Built-in services add values such as reading time, thumbnails
				and word counts.
			</Feature>
			<Feature title="Integration data">
				Integrations can add product prices, popularity and other
				plugin-specific fields.
			</Feature>
			<Feature title="Field capabilities">
				Choose which fields are searchable, filterable or sortable.
			</Feature>
		</FeatureGrid>
	</div>
);

const IntegrationsContent = () => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: '16px' } }>
		<p style={ paragraphStyle }>
			Integrations are optional data providers supplied by other plugins.
			When an integration is available for a collection type, you can
			enable it while creating the collection.
		</p>

		<FeatureGrid>
			<Feature title="WooCommerce">
				Product prices and popularity fields for product collections.
			</Feature>
			<Feature title="Third-party plugins">
				Any plugin can register a provider and expose extra record
				fields.
			</Feature>
			<Feature title="Choose per collection">
				Enable only the integrations that make sense for each
				collection.
			</Feature>
		</FeatureGrid>

		<p style={ mutedStyle }>
			Integrations are optional. The core record fields work without them.
		</p>
	</div>
);

const CredentialsContent = ( {
	values,
	setValue,
	configured,
}: {
	values: SetupValues;
	setValue: SetupSetValue;
	configured: boolean;
} ) => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: '16px' } }>
		{ configured && (
			<div
				style={ {
					display: 'flex',
					alignItems: 'center',
					gap: '8px',
					padding: '10px 12px',
					border: `1px solid ${ SUCCESS_BORDER }`,
					borderRadius: '8px',
					background: SUCCESS_BACKGROUND,
					color: SUCCESS_TEXT,
					fontSize: '13px',
					fontWeight: 500,
				} }
			>
				<Icon icon={ check } size={ 18 } />
				<span>Algolia is already connected.</span>
			</div>
		) }

		<p style={ paragraphStyle }>
			Intelligent Search stores records in Algolia and queries the index
			from the front end. Add the credentials from your Algolia dashboard.
		</p>

		<TextControl
			label="Application ID"
			value={ values.application_id }
			onChange={ ( value ) => setValue( 'application_id', value ) }
			help="The Algolia application ID."
			placeholder="XXXXXXXXXX"
		/>

		<TextControl
			label="Search-only API key"
			value={ values.search_key }
			onChange={ ( value ) => setValue( 'search_key', value ) }
			help="Public key used by the front-end search blocks. It can only read results."
		/>

		<TextControl
			label="Write API key"
			type="password"
			value={ values.write_key }
			onChange={ ( value ) => setValue( 'write_key', value ) }
			help="Secret admin key used to index collections. Never exposed to visitors."
		/>

		<p style={ mutedStyle }>
			Analytics credentials can be added later in Settings.{ ' ' }
			<a
				href="https://dashboard.algolia.com/account/api-keys"
				target="_blank"
				rel="noreferrer"
				style={ { color: ACCENT_COLOR } }
			>
				Find your Algolia keys
			</a>
			.
		</p>
	</div>
);

const welcomeStep = (): WizardStep< SetupValues > => ( {
	id: 'welcome',
	title: 'Welcome to Intelligent Search',
	description: 'A quick tour before you create your first collection.',
	content: () => <WelcomeContent />,
} );

const collectionsStep = (): WizardStep< SetupValues > => ( {
	id: 'collections',
	title: 'Collections',
	description: 'Collections decide what is searchable and how it behaves.',
	content: () => <CollectionsContent />,
} );

const dataStep = (): WizardStep< SetupValues > => ( {
	id: 'data',
	title: 'Data and data services',
	description: 'Records and services turn content into searchable fields.',
	content: () => <DataContent />,
} );

const integrationsStep = (): WizardStep< SetupValues > => ( {
	id: 'integrations',
	title: 'Integrations',
	description:
		'Optional providers add fields from other plugins to your collections.',
	content: () => <IntegrationsContent />,
} );

const credentialsStep = (
	configured: boolean,
	onConfigured: () => void
): WizardStep< SetupValues > => ( {
	id: 'algolia',
	title: 'Connect Algolia',
	description: 'Algolia powers the search index and the results visitors see.',
	validate: async ( values ) => {
		const applicationId = values.application_id.trim();
		const searchKey = values.search_key.trim();
		const writeKey = values.write_key.trim();

		if ( ! applicationId || ! searchKey || ! writeKey ) {
			return 'Enter the application ID, search-only API key and write API key.';
		}

		try {
			await apiFetch( {
				path: '/intelligent-search/v1/settings',
				method: 'POST',
				data: {
					application_id: applicationId,
					search_key: searchKey,
					write_key: writeKey,
					analytics_key: values.analytics_key,
					analytics_region: values.analytics_region,
				},
			} );

			onConfigured();
			return null;
		} catch ( error ) {
			return getErrorText(
				error,
				'Unable to save the Algolia credentials.'
			);
		}
	},
	content: ( { values, setValue } ) => (
		<CredentialsContent
			values={ values }
			setValue={ setValue }
			configured={ configured }
		/>
	),
} );

export const SetupWizard = ( {
	settings,
	collectionTypes,
	onFinished,
	onSkip,
}: SetupWizardProps ) => {
	const [ credentialsConfigured, setCredentialsConfigured ] = useState( () =>
		Boolean(
			settings.application_id &&
				settings.search_key &&
				settings.write_key
		)
	);

	const handleCredentialsSaved = useCallback( () => {
		setCredentialsConfigured( true );
	}, [] );

	const initialValues = useMemo< SetupValues >( () => {
		const firstType = collectionTypes[ 0 ] ?? null;

		return {
			name: '',
			type_id: firstType?.type_id ?? '',
			settings: buildDefaultSettings( firstType ),
			optional_data_sources: [],
			...settings,
		};
	}, [ collectionTypes, settings ] );

	const steps = useMemo< Array< WizardStep< SetupValues > > >(
		() => [
			welcomeStep(),
			collectionsStep(),
			dataStep(),
			integrationsStep(),
			credentialsStep( credentialsConfigured, handleCredentialsSaved ),
			detailsStep< SetupValues >( {
				title: 'Create your first collection',
			} ),
			typeStep< SetupValues >( collectionTypes ),
			fieldsStep< SetupValues >( collectionTypes ),
			previewStep< SetupValues >( collectionTypes ),
		],
		[ collectionTypes, credentialsConfigured, handleCredentialsSaved ]
	);

	return (
		<Wizard
			steps={ steps }
			initialValues={ initialValues }
			onCancel={ onSkip }
			onSubmit={ async ( values ) => {
				await createCollection( values );
				await onFinished();
			} }
			labels={ {
				cancel: 'Skip setup',
				submit: 'Create collection',
				submitting: 'Creating…',
			} }
			headingLevel={ 2 }
		/>
	);
};

export default SetupWizard;
