/**
 * @module paste-cleanup/pastefromclipboardcommand
 */

import { Command } from '@ckeditor/ckeditor5-core';

import { createDataTransfer, readClipboard } from './clipboardreader.js';

/**
 * Reads the clipboard and pastes it as if the user pressed Ctrl+V: the content goes through
 * the `clipboardInput` pipeline, so PasteFromOffice and PasteCleanup still apply.
 *
 * - mode `'html'` (the `pasteFromWord` command): the formatted content, cleaned up;
 * - mode `'text'` (the `pastePlainText` command): only the text, every format dropped.
 */
export default class PasteFromClipboardCommand extends Command {
	/**
	 * @param {module:core/editor/editor~Editor} editor
	 * @param {'html'|'text'} mode
	 * @param {Object} [options]
	 * @param {Clipboard} [options.clipboard] The clipboard to read, for tests.
	 */
	constructor( editor, mode, { clipboard } = {} ) {
		super( editor );

		this.mode = mode;
		this._clipboard = clipboard;
	}

	refresh() {
		const model = this.editor.model;

		this.isEnabled = model.canEditAt( model.document.selection );
	}

	/**
	 * @returns {Promise<boolean>} `false` when the clipboard holds nothing to paste.
	 * @throws {ClipboardReadError} When the clipboard cannot be read.
	 */
	async execute() {
		const options = { html: this.mode == 'html' };

		if ( this._clipboard ) {
			options.clipboard = this._clipboard;
		}

		const { html, text } = await readClipboard( options );

		if ( !html && !text ) {
			return false;
		}

		const dataTransfer = this.mode == 'html' ?
			createDataTransfer( { 'text/html': html, 'text/plain': text } ) :
			createDataTransfer( { 'text/plain': text } );

		const view = this.editor.editing.view;

		view.focus();
		view.document.fire( 'clipboardInput', { dataTransfer, method: 'paste' } );

		return true;
	}
}
