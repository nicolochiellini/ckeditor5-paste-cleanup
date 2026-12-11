// CKEditor's source modules import CSS and SVG files, which webpack handles in a real build.
// In Node: CSS becomes an empty module, SVG a module exporting the file content as a string.
import { register } from 'node:module';

register( 'data:text/javascript,' + encodeURIComponent( `
import { readFile } from 'node:fs/promises';

export async function load( url, context, nextLoad ) {
	if ( url.endsWith( '.css' ) ) {
		return { format: 'module', source: '', shortCircuit: true };
	}

	if ( url.endsWith( '.svg' ) ) {
		const svg = await readFile( new URL( url ), 'utf8' );

		return { format: 'module', source: 'export default ' + JSON.stringify( svg ) + ';', shortCircuit: true };
	}

	return nextLoad( url, context );
}
` ) );
