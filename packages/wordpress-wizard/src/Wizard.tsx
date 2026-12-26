import { Button, Notice, Spinner } from '@wordpress/components';
import { createElement, useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { WizardFooter } from './WizardFooter';
import { WizardProgress } from './WizardProgress';
import { useWizard } from './useWizard';
import type {
	WizardLabels,
	WizardProps,
	WizardRenderContext,
	WizardValues,
} from './types';
import { getDefaultLabels, mergeLabels } from './utils';

/**
 * A generic multi-step wizard shell for WordPress admin interfaces.
 *
 * The component knows nothing about the data being collected: each step
 * supplies its own content, validation, and labels. Use `onSubmit` for the
 * final action; throw an error there to show it inside the wizard.
 *
 * @param props The wizard configuration.
 */
export function Wizard<TValues extends object = WizardValues>(
	props: WizardProps<TValues>
) {
	const {
		steps,
		initialValues,
		initialStep,
		onSubmit,
		onCancel,
		onStepChange,
		onValidationError,
		labels: labelOverrides,
		className,
		style,
		showProgress = true,
		showStepCounter = false,
		headingLevel = 1,
		isLoading = false,
		loadingContent,
		renderProgress,
		renderHeader,
		renderFooter,
		renderError,
	} = props;

	const wizard = useWizard<TValues>({
		steps,
		initialValues,
		initialStep,
		onSubmit,
		onCancel,
		onStepChange,
		onValidationError,
	});

	const labels = useMemo<WizardLabels>(
		() => mergeLabels(getDefaultLabels(), labelOverrides),
		[labelOverrides]
	);

	const rootClassName = ['wordpress-wizard', className]
		.filter(Boolean)
		.join(' ');

	if (isLoading) {
		return (
			<div className={rootClassName} style={style}>
				{loadingContent ? (
					<div className="wordpress-wizard__body">
						{loadingContent}
					</div>
				) : (
					<div
						className="wordpress-wizard__loading"
						role="status"
						aria-live="polite"
					>
						<Spinner />
						<span className="wordpress-wizard__loading-label">
							{labels.loading}
						</span>
					</div>
				)}
			</div>
		);
	}

	const currentStep = wizard.currentStep;

	if (!currentStep) {
		return (
			<div className={rootClassName} style={style}>
				<div className="wordpress-wizard__body">
					<Notice status="warning" isDismissible={false}>
						{labels.noSteps}
					</Notice>
				</div>
			</div>
		);
	}

	const context: WizardRenderContext<TValues> = {
		...wizard,
		step: currentStep,
		stepIndex: wizard.currentStepIndex,
		labels,
	};

	return (
		<div className={rootClassName} style={style}>
			{showProgress &&
				(renderProgress ? (
					renderProgress(context)
				) : (
					<WizardProgress
						currentStepIndex={wizard.currentStepIndex}
						totalSteps={wizard.steps.length}
						label={labels.progress}
					/>
				))}

			{onCancel && (
				<div className="wordpress-wizard__topbar">
					<Button
						variant="tertiary"
						onClick={context.cancel}
						disabled={context.isBusy}
					>
						{labels.cancel}
					</Button>
				</div>
			)}

			<div className="wordpress-wizard__body">
				{renderHeader ? (
					renderHeader(context)
				) : (
					<header className="wordpress-wizard__header">
						{createElement(
							`h${headingLevel}`,
							{ className: 'wordpress-wizard__title' },
							context.step.title
						)}

						{context.step.description && (
							<p className="wordpress-wizard__description">
								{context.step.description}
							</p>
						)}

						{showStepCounter && (
							<p className="wordpress-wizard__step-counter">
								{sprintf(
									/* translators: 1: current step number, 2: total number of steps. */
									__('Step %1$d of %2$d', 'wordpress-wizard'),
									wizard.currentStepIndex + 1,
									wizard.steps.length
								)}
							</p>
						)}
					</header>
				)}

				{context.error && (
					<div className="wordpress-wizard__error">
						{renderError ? (
							renderError(context.error)
						) : (
							<Notice
								status="error"
								isDismissible
								onRemove={context.clearError}
							>
								{context.error}
							</Notice>
						)}
					</div>
				)}

				<div
					className="wordpress-wizard__content"
					role="group"
					aria-label={context.step.title}
				>
					{context.step.content(context)}
				</div>

				{renderFooter ? (
					renderFooter(context)
				) : (
					<WizardFooter context={context} />
				)}
			</div>
		</div>
	);
}
