import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import type {
	UseWizardOptions,
	UseWizardResult,
	WizardStep,
	WizardValues,
} from './types';
import { findStepIndex, getErrorMessage, getProgress } from './utils';

/**
 * Headless wizard state. Use this when you need the behavior without the
 * built-in layout, or render `<Wizard>` for the standard UI.
 *
 * @param options The wizard options.
 */
export function useWizard<TValues extends object = WizardValues>(
	options: UseWizardOptions<TValues>
): UseWizardResult<TValues> {
	const {
		steps,
		initialValues,
		initialStep,
		onSubmit,
		onCancel,
		onStepChange,
		onValidationError,
	} = options;

	const [values, setValuesState] = useState<TValues>(
		() => ({ ...(initialValues ?? {}) }) as TValues
	);
	const [stepIndex, setStepIndex] = useState<number>(() =>
		findStepIndex(steps, initialStep)
	);
	const [error, setErrorState] = useState<string | null>(null);
	const [isValidating, setIsValidating] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Guards against rapid double clicks before React has committed the
	// validating/submitting state.
	const busyRef = useRef(false);

	// Keep the index valid when steps are added or removed asynchronously.
	useEffect(() => {
		if (steps.length === 0) {
			if (stepIndex !== 0) {
				setStepIndex(0);
			}
			return;
		}

		if (stepIndex > steps.length - 1) {
			setStepIndex(steps.length - 1);
		}
	}, [steps.length, stepIndex]);

	const setValue = useCallback(
		<K extends keyof TValues>(key: K, value: TValues[K]) => {
			setValuesState(
				(current) => ({ ...current, [key]: value }) as TValues
			);
		},
		[]
	);

	const setValues = useCallback((patch: Partial<TValues>) => {
		setValuesState((current) => ({ ...current, ...patch }) as TValues);
	}, []);

	const setError = useCallback((message: string | null) => {
		setErrorState(message);
	}, []);

	const clearError = useCallback(() => {
		setErrorState(null);
	}, []);

	const reset = useCallback(() => {
		setValuesState({ ...(initialValues ?? {}) } as TValues);
		setStepIndex(findStepIndex(steps, initialStep));
		setErrorState(null);
		setIsValidating(false);
		setIsSubmitting(false);
		busyRef.current = false;
	}, [initialValues, initialStep, steps]);

	const goToStep = useCallback(
		(target: number | string) => {
			if (busyRef.current || steps.length === 0) {
				return;
			}

			const nextIndex =
				typeof target === 'number'
					? Math.max(0, Math.min(target, steps.length - 1))
					: steps.findIndex((step) => step.id === target);

			if (nextIndex < 0 || nextIndex >= steps.length) {
				return;
			}

			setErrorState(null);

			if (nextIndex === stepIndex) {
				return;
			}

			setStepIndex(nextIndex);

			const nextStep = steps[nextIndex];
			if (nextStep) {
				onStepChange?.(nextIndex, nextStep);
			}
		},
		[steps, stepIndex, onStepChange]
	);

	const goBack = useCallback(() => {
		if (stepIndex <= 0) {
			return;
		}

		goToStep(stepIndex - 1);
	}, [stepIndex, goToStep]);

	const validateStep = useCallback(
		async (step: WizardStep<TValues>): Promise<string | null> => {
			if (!step.validate) {
				return null;
			}

			try {
				const result = await step.validate(values);
				return result ? String(result) : null;
			} catch (validationError) {
				return getErrorMessage(
					validationError,
					'This step could not be validated.'
				);
			}
		},
		[values]
	);

	const goNext = useCallback(async (): Promise<boolean> => {
		if (busyRef.current || steps.length === 0) {
			return false;
		}

		if (stepIndex >= steps.length - 1) {
			return false;
		}

		const step = steps[stepIndex];
		if (!step) {
			return false;
		}

		busyRef.current = true;
		setErrorState(null);

		try {
			if (step.validate) {
				setIsValidating(true);
				const validationError = await validateStep(step);

				if (validationError) {
					setErrorState(validationError);
					onValidationError?.(validationError, step);
					return false;
				}
			}

			const nextIndex = stepIndex + 1;
			setStepIndex(nextIndex);

			const nextStep = steps[nextIndex];
			if (nextStep) {
				onStepChange?.(nextIndex, nextStep);
			}

			return true;
		} finally {
			setIsValidating(false);
			busyRef.current = false;
		}
	}, [steps, stepIndex, validateStep, onValidationError, onStepChange]);

	const submit = useCallback(async (): Promise<boolean> => {
		if (busyRef.current) {
			return false;
		}

		const step = steps[stepIndex];
		if (!step) {
			return false;
		}

		busyRef.current = true;
		setErrorState(null);

		try {
			if (step.validate) {
				setIsValidating(true);
				const validationError = await validateStep(step);

				if (validationError) {
					setErrorState(validationError);
					onValidationError?.(validationError, step);
					return false;
				}
			}

			setIsSubmitting(true);

			try {
				await onSubmit(values);
				return true;
			} catch (submitError) {
				setErrorState(
					getErrorMessage(
						submitError,
						'Unable to complete the wizard.'
					)
				);
				return false;
			} finally {
				setIsSubmitting(false);
			}
		} finally {
			setIsValidating(false);
			busyRef.current = false;
		}
	}, [steps, stepIndex, validateStep, onSubmit, values, onValidationError]);

	const cancel = useCallback(() => {
		onCancel?.();
	}, [onCancel]);

	const currentStep = steps[stepIndex];
	const isFirstStep = stepIndex === 0;
	const isLastStep = steps.length === 0 || stepIndex === steps.length - 1;
	const progress = getProgress(stepIndex, steps.length);
	const isBusy = isValidating || isSubmitting;

	return {
		values,
		setValue,
		setValues,
		reset,
		steps,
		currentStep,
		currentStepIndex: stepIndex,
		isFirstStep,
		isLastStep,
		progress,
		error,
		setError,
		clearError,
		isValidating,
		isSubmitting,
		isBusy,
		goToStep,
		goBack,
		goNext,
		submit,
		cancel,
	};
}
