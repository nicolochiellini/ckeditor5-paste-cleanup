/**
 * @module paste-cleanup/icons
 *
 * CKEditor has no paste icon, and its "text" icon is the same drawing as the font size one:
 * a clipboard with a T, so "paste as plain text" cannot be mistaken for another button.
 */

export const IconPastePlainText = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">' +
	// The board: a frame open at the top, where the clip sits.
	'<path d="M6.5 3H5a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 5 18h10a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 15 3h-1.5v1.5H15v12H5v-12h1.5z"/>' +
	// The clip.
	'<path d="M8 1.5h4a1 1 0 0 1 1 1V5a.5.5 0 0 1-.5.5h-5A.5.5 0 0 1 7 5V2.5a1 1 0 0 1 1-1z"/>' +
	// The T.
	'<path d="M7 7.5h6V9h-2.25v5.5h-1.5V9H7z"/>' +
	'</svg>';
