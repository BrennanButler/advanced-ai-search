import { __ } from '@wordpress/i18n';
import type { WizardLabels, WizardStep } from './types';

/**
 * Built-in labels. Consumers can override any of these with `labels`.
 */
export const getDefaultLabels = (): WizardLabels => ({
	cancel: __('Cancel', 'wordpress-wizard'),
	back: __('Back', 'wordpress-wizard'),
	continue: __('Continue', 'wordpress-wizard'),
	submit: __('Finish', 'wordpress-wizard'),
	submitting: __('Submitting…', 'wordpress-wizard'),
	progress: __('Wizard progress', 'wordpress-wizard'),
	loading: __('Loading…', 'wordpress-wizard'),
	noSteps: __('No wizard steps were provided.', 'wordpress-wizard'),
});

/**
 * Merge consumer overrides over the defaults, ignoring empty or undefined
 * values so a sparse labels object cannot blank out a built-in string.
 *
 * @param defaults  The built-in labels.
 * @param overrides Optional consumer overrides.
 * @return The merged labels.
 */
export const mergeLabels = (
	defaults: WizardLabels,
	overrides?: Partial<WizardLabels>
): WizardLabels => {
	const merged = { ...defaults };

	if (!overrides) {
		return merged;
	}

	(Object.keys(overrides) as Array<keyof WizardLabels>).forEach((key) => {
		const value = overrides[key];
		if (typeof value === 'string' && value !== '') {
			merged[key] = value;
		}
	});

	return merged;
};

/**
 * Resolve a step index by number or id, clamped to the available steps.
 *
 * @param steps  The available steps.
 * @param target Optional step index or id.
 * @return The resolved step index.
 */
export const findStepIndex = <TValues extends object>(
	steps: Array<WizardStep<TValues>>,
	target?: number | string
): number => {
	if (steps.length === 0 || target === undefined) {
		return 0;
	}

	if (typeof target === 'number') {
		return Math.max(0, Math.min(target, steps.length - 1));
	}

	const index = steps.findIndex((step) => step.id === target);

	return index === -1 ? 0 : index;
};

/**
 * Progress percentage for the current step. The first step is 0% and the last
 * step is 100%. A single-step wizard stays at 0%.
 *
 * @param stepIndex  The current step index.
 * @param totalSteps The total number of steps.
 * @return The progress percentage.
 */
export const getProgress = (stepIndex: number, totalSteps: number): number => {
	if (totalSteps <= 1) {
		return 0;
	}

	return Math.round((stepIndex / (totalSteps - 1)) * 100);
};

/**
 * Turn anything thrown by validation or submit into a user-facing message.
 * WordPress REST errors are plain objects with a `message` property.
 *
 * @param error    The thrown value.
 * @param fallback The fallback message.
 * @return The resolved message.
 */
export const getErrorMessage = (error: unknown, fallback: string): string => {
	if (typeof error === 'string' && error !== '') {
		return error;
	}

	if (error instanceof Error && error.message !== '') {
		return error.message;
	}

	if (error && typeof error === 'object' && 'message' in error) {
		const message = (error as { message?: unknown }).message;

		if (typeof message === 'string' && message !== '') {
			return message;
		}
	}

	return fallback;
};
