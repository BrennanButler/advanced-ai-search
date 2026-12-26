import type { CSSProperties, ReactNode } from 'react';

/**
 * Default shape for wizard values when the consumer does not provide a type.
 */
export type WizardValues = Record<string, unknown>;

/**
 * User-facing text used by the built-in layout.
 *
 * Consumers can override any string through the `labels` prop.
 */
export interface WizardLabels {
	cancel: string;
	back: string;
	continue: string;
	submit: string;
	submitting: string;
	progress: string;
	loading: string;
	noSteps: string;
}

/**
 * Everything a step's content or a custom renderer can use.
 */
export interface WizardStepContext<TValues extends object = WizardValues> {
	values: TValues;
	setValue: <K extends keyof TValues>(key: K, value: TValues[K]) => void;
	setValues: (patch: Partial<TValues>) => void;
	steps: Array<WizardStep<TValues>>;
	step: WizardStep<TValues>;
	stepIndex: number;
	isFirstStep: boolean;
	isLastStep: boolean;
	progress: number;
	error: string | null;
	clearError: () => void;
	isValidating: boolean;
	isSubmitting: boolean;
	isBusy: boolean;
	goToStep: (step: number | string) => void;
	goBack: () => void;
	goNext: () => Promise<boolean>;
	submit: () => Promise<boolean>;
	cancel: () => void;
}

/**
 * Context passed to custom progress, header, and footer renderers.
 */
export interface WizardRenderContext<
	TValues extends object = WizardValues,
> extends WizardStepContext<TValues> {
	labels: WizardLabels;
}

/**
 * A single step in a wizard.
 */
export interface WizardStep<TValues extends object = WizardValues> {
	/** Stable identifier used by `goToStep()`. */
	id: string;
	/** Heading shown for this step. */
	title: string;
	/** Optional supporting text below the heading. */
	description?: string;
	/** Renders the step body. */
	content: (context: WizardStepContext<TValues>) => ReactNode;
	/**
	 * Return an error message to block advancing or submitting. Validation can
	 * be asynchronous; returning `null` or `undefined` allows the step.
	 */
	validate?: (
		values: TValues
	) => string | null | undefined | Promise<string | null | undefined>;
	/** Overrides the "Continue" label for this step. */
	nextLabel?: string;
	/** Overrides the submit label when this is the last step. */
	submitLabel?: string;
	/** Hides the back button even when the step is not the first. */
	hideBack?: boolean;
}

export interface UseWizardOptions<TValues extends object = WizardValues> {
	steps: Array<WizardStep<TValues>>;
	initialValues?: Partial<TValues>;
	/** Index or step id to start on. Defaults to the first step. */
	initialStep?: number | string;
	/** Called on submit. Throw to show an error in the wizard. */
	onSubmit: (values: TValues) => void | Promise<void>;
	onCancel?: () => void;
	onStepChange?: (stepIndex: number, step: WizardStep<TValues>) => void;
	onValidationError?: (message: string, step: WizardStep<TValues>) => void;
}

export interface UseWizardResult<TValues extends object = WizardValues> {
	values: TValues;
	setValue: <K extends keyof TValues>(key: K, value: TValues[K]) => void;
	setValues: (patch: Partial<TValues>) => void;
	reset: () => void;
	steps: Array<WizardStep<TValues>>;
	currentStep: WizardStep<TValues> | undefined;
	currentStepIndex: number;
	isFirstStep: boolean;
	isLastStep: boolean;
	progress: number;
	error: string | null;
	setError: (message: string | null) => void;
	clearError: () => void;
	isValidating: boolean;
	isSubmitting: boolean;
	isBusy: boolean;
	goToStep: (step: number | string) => void;
	goBack: () => void;
	goNext: () => Promise<boolean>;
	submit: () => Promise<boolean>;
	cancel: () => void;
}

export interface WizardProgressProps {
	currentStepIndex: number;
	totalSteps: number;
	/** Accessible name for the progress bar. */
	label: string;
	className?: string;
}

export interface WizardProps<
	TValues extends object = WizardValues,
> extends UseWizardOptions<TValues> {
	labels?: Partial<WizardLabels>;
	className?: string;
	style?: CSSProperties;
	/** Show the progress bar. Defaults to true. */
	showProgress?: boolean;
	/** Show "Step X of Y" below the heading. Defaults to false. */
	showStepCounter?: boolean;
	/** Heading level for the step title. Defaults to 1. */
	headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
	/** Render a loading state instead of the wizard. */
	isLoading?: boolean;
	/** Replaces the default loading state. Rendered inside the wizard body. */
	loadingContent?: ReactNode;
	renderProgress?: (context: WizardRenderContext<TValues>) => ReactNode;
	renderHeader?: (context: WizardRenderContext<TValues>) => ReactNode;
	renderFooter?: (context: WizardRenderContext<TValues>) => ReactNode;
	/** Replaces the default error notice. */
	renderError?: (error: string) => ReactNode;
}
