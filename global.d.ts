declare module '*.scss';

interface AdvancedSearchWidget {
	name: string;
	widgetClass: string;
	widgetFunc: CallableFunction;
}

declare global {
	interface Window {
		advancedSearchWidgets?: AdvancedSearchWidget[];
	}
}

export {};
