// CKEditor's source modules import their CSS: in Node replace every .css import with an empty module.
import { register } from 'node:module';

register( 'data:text/javascript,' + encodeURIComponent( `
export async function load( url, context, nextLoad ) {
	if ( url.endsWith( '.css' ) ) {
		return { format: 'module', source: '', shortCircuit: true };
	}

	return nextLoad( url, context );
}
` ) );
