# wordpress-wizard

A reusable, accessible multi-step wizard for WordPress admin interfaces.

The package is intentionally **generic**. It provides the wizard shell — step
state, progress, validation, async submit, error handling, and navigation — but
does not know anything about collections, API endpoints, record previews, or
plugin settings. You supply the steps and their content.

This package is pre-1.0. The API may change before a stable release.

## Installation

```bash
npm install wordpress-wizard
```

For development inside this repository, the package is an npm workspace under
`packages/wordpress-wizard`:

```bash
# from the repository root
npm install
npm run build --workspace wordpress-wizard
npm run typecheck --workspace wordpress-wizard
```

The consuming plugin is linked automatically by npm workspaces. The root
`npm run build` also rebuilds this package before the admin bundle.

```bash
# in an external consuming plugin/theme
npm install file:path/to/packages/wordpress-wizard
```

The package expects these peers to be available in the consuming project:

- `react` (`>=18`)
- `@wordpress/components` (`>=27`)
- `@wordpress/element` (`>=6`)
- `@wordpress/i18n` (`>=5`)

When using `@wordpress/scripts` or `@wordpress/build`, the `@wordpress/*` peers
are externalized and resolve to the WordPress globals already loaded in the
admin page. No extra build configuration is required.

Import the stylesheet once in the consuming app:

```ts
import 'wordpress-wizard/style.css';
```

## Quick start

```tsx
import { CheckboxControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { Wizard } from 'wordpress-wizard';
import type { WizardStep } from 'wordpress-wizard';
import 'wordpress-wizard/style.css';

interface SetupValues {
	apiKey: string;
	enableAnalytics: boolean;
}

export function SetupWizard() {
	const [ isOpen, setIsOpen ] = useState( true );

	const steps: Array< WizardStep< SetupValues > > = [
		{
			id: 'welcome',
			title: 'Welcome to the setup wizard',
			description: 'Let’s get your plugin configured.',
			content: () => <p>This step only needs the Continue button.</p>,
		},
		{
			id: 'credentials',
			title: 'Connect your account',
			validate: ( values ) =>
				values.apiKey.trim()
					? null
					: 'Enter an API key to continue.',
			content: ( { values, setValue } ) => (
				<TextControl
					label="API key"
					value={ values.apiKey }
					onChange={ ( value ) => setValue( 'apiKey', value ) }
				/>
			),
		},
		{
			id: 'preferences',
			title: 'Choose your preferences',
			submitLabel: 'Finish setup',
			content: ( { values, setValue, isSubmitting } ) => (
				<CheckboxControl
					label="Enable analytics"
					checked={ values.enableAnalytics }
					disabled={ isSubmitting }
					onChange={ ( value ) =>
						setValue( 'enableAnalytics', value )
					}
				/>
			),
		},
	];

	if ( ! isOpen ) {
		return null;
	}

	return (
		<Wizard
			steps={ steps }
			initialValues={ { apiKey: '', enableAnalytics: true } }
			onCancel={ () => setIsOpen( false ) }
			onSubmit={ async ( values ) => {
				await savePluginSettings( values );
				setIsOpen( false );
			} }
			labels={ { submitting: 'Saving…' } }
		/>
	);
}
```

`onSubmit` can throw (or return a rejected promise) to show an error inside the
wizard. The consumer is responsible for closing the wizard or navigating away
on success.

## Collection wizard example

The same shell can drive the collection creation flow. Only the shell comes
from this package; the collection type picker, API adapter, and record preview
stay in the consumer.

```tsx
import { TextControl } from '@wordpress/components';
import { Wizard } from 'wordpress-wizard';
import type { WizardStep } from 'wordpress-wizard';

interface CollectionValues {
	name: string;
	typeId: string;
	settings: Record< string, string >;
	optionalDataSources: string[];
}

const steps: Array< WizardStep< CollectionValues > > = [
	{
		id: 'details',
		title: 'Create a data collection',
		description: 'Start by giving it a memorable name.',
		validate: ( values ) =>
			values.name.trim() ? null : 'Please enter a collection name.',
		content: ( { values, setValue } ) => (
			<TextControl
				label="Collection name"
				value={ values.name }
				onChange={ ( name ) => setValue( 'name', name ) }
			/>
		),
	},
	{
		id: 'type',
		title: 'Choose a collection type',
		content: ( { values, setValue } ) => (
			<CollectionTypeSelect
				value={ values.typeId }
				onChange={ ( typeId ) => setValue( 'typeId', typeId ) }
			/>
		),
	},
	{
		id: 'preview',
		title: 'Preview the data',
		content: ( { values } ) => (
			<CollectionPreview values={ values } />
		),
	},
];

<Wizard
	steps={ steps }
	initialValues={ {
		name: '',
		typeId: '',
		settings: {},
		optionalDataSources: [],
	} }
	onCancel={ onClose }
	onSubmit={ async ( values ) => {
		await createCollection( values );
		onCreated();
	} }
	labels={ {
		submit: 'Create collection',
		submitting: 'Creating…',
	} }
/>;
```

## API

### `<Wizard />`

| Prop | Type | Description |
| --- | --- | --- |
| `steps` | `WizardStep<TValues>[]` | Required. The ordered steps. |
| `initialValues` | `Partial<TValues>` | Initial wizard values. Read once on mount. |
| `initialStep` | `number \| string` | Index or step id to start on. Defaults to the first step. |
| `onSubmit` | `(values: TValues) => void \| Promise<void>` | Required. Runs on the last step after validation. Throw to show an error. |
| `onCancel` | `() => void` | Shows the Cancel button when provided. |
| `onStepChange` | `(index, step) => void` | Called after a successful step change. |
| `onValidationError` | `(message, step) => void` | Called when a step's `validate` blocks navigation. |
| `labels` | `Partial<WizardLabels>` | Overrides the built-in text. |
| `showProgress` | `boolean` | Shows the progress bar. Defaults to `true`. |
| `showStepCounter` | `boolean` | Shows “Step X of Y”. Defaults to `false`. |
| `isLoading` | `boolean` | Renders a loading state instead of the wizard. |
| `loadingContent` | `ReactNode` | Replaces the default loading state. |
| `renderProgress` | `(context) => ReactNode` | Replaces the progress bar. |
| `renderHeader` | `(context) => ReactNode` | Replaces the title/description block. |
| `renderFooter` | `(context) => ReactNode` | Replaces the Back/Continue footer. |
| `renderError` | `(error) => ReactNode` | Replaces the error notice. |

### `WizardStep<TValues>`

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Required. Stable id used by `goToStep()`. |
| `title` | `string` | Required. Step heading. |
| `description` | `string` | Optional supporting text. |
| `content` | `(context) => ReactNode` | Required. Renders the step body. |
| `validate` | `(values) => string \| null \| Promise<...>` | Blocks Continue/Submit when a message is returned. |
| `nextLabel` | `string` | Overrides the Continue label for this step. |
| `submitLabel` | `string` | Overrides the submit label on the last step. |
| `hideBack` | `boolean` | Hides the Back button for this step. |

The content and custom renderers receive a `WizardStepContext` with:

- `values`, `setValue(key, value)`, `setValues(patch)`
- `steps`, `step`, `stepIndex`, `isFirstStep`, `isLastStep`, `progress`
- `error`, `clearError`, `isValidating`, `isSubmitting`, `isBusy`
- `goToStep(idOrIndex)`, `goBack()`, `goNext()`, `submit()`, `cancel()`

`goNext()` and `submit()` return `Promise<boolean>` so custom footers can react
to the result. `goToStep()` is an escape hatch for custom step lists and does
not validate intermediate steps.

### `useWizard()`

Use the headless hook when you need the behavior without the built-in layout.

```tsx
const wizard = useWizard( {
	steps,
	initialValues,
	onSubmit,
	onCancel,
} );

return (
	<>
		<button onClick={ () => void wizard.goNext() }>Next</button>
		<button onClick={ () => void wizard.submit() }>Finish</button>
	</>
);
```

The hook returns the same state and navigation helpers listed above, plus
`reset()`.

### `<WizardProgress />`

```tsx
<WizardProgress
	currentStepIndex={ 1 }
	totalSteps={ 4 }
	label="Setup progress"
/>
```

## Styling

The package ships `dist/index.css`, exported as `wordpress-wizard/style.css`.
Classes are prefixed with `wordpress-wizard__`.

Override the theme through the CSS variables on `.wordpress-wizard`:

```css
.my-setup-screen .wordpress-wizard {
	--ww-accent: #3858e9;
	--ww-text: #1d2327;
	--ww-muted: #646970;
	--ww-border: #dcdcde;
	--ww-body-max-width: 720px;
}
```

## Notes

- The package deliberately uses stable `@wordpress/components` primitives
  (`Button`, `Notice`, `Spinner`) and does not depend on `@wordpress/ui`.
- `values` are shallow-merged. For nested values, update the whole nested value
  with `setValue()`, or use `setValues()` with a new object.
- `initialValues` and `initialStep` are read once. Remount the wizard with a
  React `key` when starting a different flow.
- Only the current step is validated by default. Steps are validated as the
  user advances; `onSubmit` validates the last step again.

## Development

```bash
# from the repository root
npm install
npm run typecheck --workspace wordpress-wizard
npm run build --workspace wordpress-wizard
```

The build emits ESM, CommonJS, type declarations, and CSS in `dist/`.

Before publishing, change the package name (or scope it) if `wordpress-wizard`
is not available in your registry.

## License

GPL-2.0-or-later.
