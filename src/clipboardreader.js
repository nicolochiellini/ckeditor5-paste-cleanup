/**
 * @module paste-cleanup/clipboardreader
 *
 * Reads the system clipboard with the asynchronous Clipboard API, for the paste buttons.
 * Browsers allow it only on HTTPS (or localhost) and only after a click: Chrome asks the
 * user for permission once, Firefox and Safari show a small "Paste" button to confirm.
 */

/**
 * Thrown when the clipboard cannot be read: no API (old browser, plain HTTP) or the user
 * or the browser refused.
 */
export class ClipboardReadError extends Error {
	constructor( reason, cause ) {
		super( `Cannot read the clipboard: ${ reason }.` );
		this.name = 'ClipboardReadError';
		this.reason = reason;
		this.cause = cause;
	}
}

/**
 * Reads the clipboard.
 *
 * @param {Object} options
 * @param {boolean} options.html Read the `text/html` flavour too. `false` reads only the plain text.
 * @param {Clipboard} [options.clipboard] The clipboard to read, for tests. Defaults to `navigator.clipboard`.
 * @returns {Promise<{html: string, text: string}>} Empty strings for the flavours not present.
 */
export async function readClipboard( { html, clipboard = globalThis.navigator?.clipboard } ) {
	if ( !clipboard ) {
		throw new ClipboardReadError( 'unsupported' );
	}

	try {
		if ( !html ) {
			if ( typeof clipboard.readText != 'function' ) {
				throw new ClipboardReadError( 'unsupported' );
			}

			return { html: '', text: await clipboard.readText() };
		}

		// Without read() (older Firefox) fall back to the plain text.
		if ( typeof clipboard.read != 'function' ) {
			return { html: '', text: await clipboard.readText() };
		}

		// Chrome sanitizes the HTML it hands out, dropping the <style> and <meta> tags
		// PasteFromOffice needs to rebuild Word lists: ask for the original (Chrome 122+;
		// the other browsers ignore the option).
		const items = await clipboard.read( { unsanitized: [ 'text/html' ] } );

		return {
			html: await readType( items, 'text/html' ),
			text: await readType( items, 'text/plain' )
		};
	} catch ( error ) {
		if ( error instanceof ClipboardReadError ) {
			throw error;
		}

		throw new ClipboardReadError( error?.name == 'NotAllowedError' ? 'denied' : 'failed', error );
	}
}

async function readType( items, type ) {
	const item = items.find( clipboardItem => clipboardItem.types.includes( type ) );

	if ( !item ) {
		return '';
	}

	const blob = await item.getType( type );

	return blob.text();
}

/**
 * A minimal stand-in for CKEditor's `ViewDataTransfer`, holding what was read from the
 * clipboard, so the paste goes through the same `clipboardInput` pipeline as Ctrl+V.
 *
 * @param {Object<string, string>} data Content by MIME type; empty values are left out.
 */
export function createDataTransfer( data ) {
	const store = new Map( Object.entries( data ).filter( ( [ , value ] ) => value ) );

	return {
		get types() {
			return [ ...store.keys() ];
		},
		get files() {
			return [];
		},
		getData( type ) {
			return store.get( type ) || '';
		},
		setData( type, value ) {
			store.set( type, value );
		},
		effectAllowed: 'copy',
		dropEffect: 'copy',
		get isCanceled() {
			return false;
		}
	};
}
