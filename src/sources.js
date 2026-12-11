/**
 * @module paste-cleanup/sources
 *
 * Works out which program the pasted HTML comes from, so the cleanup can be limited
 * to some of them (config `pasteCleanup.sources`).
 */

/**
 * The sources `detectSource()` can return.
 */
export const SOURCES = Object.freeze( [ 'office', 'googleDocs', 'libreOffice', 'web' ] );

// Microsoft Word, Excel, PowerPoint and Outlook: the generator meta tag, the Office
// XML namespaces or the Mso* classes that every Word paragraph carries.
const OFFICE = [
	/<meta\b[^>]*\bcontent=["']?Microsoft\s+(?:Word|Excel|PowerPoint|Office)/i,
	/xmlns:[ow]=["']?urn:schemas-microsoft-com:office/i,
	/\bclass=["']?Mso/
];

// Google Docs wraps the copied content in an element with this id.
const GOOGLE_DOCS = [ /\bid=["']?docs-internal-guid-/i ];

// LibreOffice and OpenOffice Writer write their name in the generator meta tag.
const LIBRE_OFFICE = [ /<meta\b[^>]*\bcontent=["']?(?:LibreOffice|OpenOffice)/i ];

/**
 * Returns the source of a pasted HTML string: one of `SOURCES`.
 *
 * @param {string} html The `text/html` content of the clipboard.
 * @returns {'office'|'googleDocs'|'libreOffice'|'web'}
 */
export function detectSource( html ) {
	if ( OFFICE.some( regExp => regExp.test( html ) ) ) {
		return 'office';
	}

	if ( GOOGLE_DOCS.some( regExp => regExp.test( html ) ) ) {
		return 'googleDocs';
	}

	if ( LIBRE_OFFICE.some( regExp => regExp.test( html ) ) ) {
		return 'libreOffice';
	}

	return 'web';
}
