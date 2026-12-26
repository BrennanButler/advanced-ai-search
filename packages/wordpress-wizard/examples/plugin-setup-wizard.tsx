import { CheckboxControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { Wizard } from '../src';
import type { WizardStep } from '../src';

interface PluginSetupValues {
	apiKey: string;
	enableAnalytics: boolean;
	siteName: string;
}

/**
 * A generic plugin setup wizard. Nothing in this example is specific to the
 * collection flow; replace the submit handler with the plugin's API call.
 */
export function PluginSetupWizard() {
	const [isOpen, setIsOpen] = useState(true);

	const steps: Array<WizardStep<PluginSetupValues>> = [
		{
			id: 'welcome',
			title: 'Welcome to the setup wizard',
			description:
				'This example uses the generic shell. The package does not know anything about collections or plugin settings.',
			content: () => (
				<p>
					Use the Continue button to configure the plugin. The wizard
					handles the step state, validation, and navigation.
				</p>
			),
		},
		{
			id: 'credentials',
			title: 'Connect your account',
			description: 'Enter the API key for your account.',
			validate: (values) =>
				values.apiKey.trim() !== ''
					? null
					: 'Enter an API key to continue.',
			content: ({ values, setValue }) => (
				<TextControl
					label="API key"
					value={values.apiKey}
					onChange={(value) => setValue('apiKey', value)}
					__nextHasNoMarginBottom
				/>
			),
		},
		{
			id: 'preferences',
			title: 'Choose your preferences',
			submitLabel: 'Finish setup',
			content: ({ values, setValue, isSubmitting }) => (
				<>
					<TextControl
						label="Site name"
						value={values.siteName}
						onChange={(value) => setValue('siteName', value)}
						disabled={isSubmitting}
					/>
					<CheckboxControl
						label="Enable analytics"
						checked={values.enableAnalytics}
						onChange={(value) => setValue('enableAnalytics', value)}
					/>
				</>
			),
		},
	];

	if (!isOpen) {
		return <p>Setup complete.</p>;
	}

	return (
		<Wizard
			steps={steps}
			initialValues={{
				apiKey: '',
				enableAnalytics: true,
				siteName: '',
			}}
			onCancel={() => setIsOpen(false)}
			onSubmit={async () => {
				// Replace with the consumer's API request.
				await new Promise((resolve) => window.setTimeout(resolve, 500));
				setIsOpen(false);
			}}
			labels={{ submitting: 'Saving…' }}
		/>
	);
}

export default PluginSetupWizard;
