# ckeditor5-paste-cleanup

A [CKEditor 5](https://ckeditor.com/ckeditor-5/) plugin that cleans what is left over when
you paste from **Microsoft Word**, **Google Docs**, **LibreOffice** or a **web page**:
fonts, sizes, colours, margins, `Mso*` classes, `lang` attributes, table widths and the like.

Only the styles, classes and attributes you allow survive. The defaults keep what the basic
editor features show (bold, italic, underline, alignment, links, images, merged table cells).

It works next to the official `PasteFromOffice` plugin, which still does the structural work
(turning Word lists into real lists, unwrapping Google Docs markup). This plugin runs after
it and removes the rest. It matters most when General HTML Support (`htmlSupport`) allows all
styles: without a cleanup, everything Word writes ends up in the saved HTML.

It also ships **`PasteButtons`**: two toolbar buttons like CKEditor 4's, for people who
prefer a button to a keyboard shortcut:

- **Paste from Word** (`pasteFromWord`): pastes the formatted content, cleaned up as above;
- **Paste as plain text** (`pastePlainText`): pastes only the text.

## Install

```sh
npm install ckeditor5-paste-cleanup
```

```js
import { ClassicEditor } from '@ckeditor/ckeditor5-editor-classic';
import { PasteFromOffice } from '@ckeditor/ckeditor5-paste-from-office';
import { PasteButtons, PasteCleanup } from 'ckeditor5-paste-cleanup';

ClassicEditor.create( element, {
	plugins: [ /* ... */ PasteFromOffice, PasteCleanup, PasteButtons ],
	toolbar: [ /* ... */ 'pasteFromWord', 'pastePlainText' ],
	pasteCleanup: {
		// optional: see Configuration
	}
} );
```

Requires CKEditor 5 v47 or later; tested with 47.5 and 49.2.

## Configuration

Every key is optional; what you leave out uses the default. Lists replace the default list.

| Key | Default | What it does |
|---|---|---|
| `sources` | `[ 'office', 'googleDocs', 'libreOffice', 'web' ]` | Which pastes are cleaned. Content copied from a CKEditor 5 editor and plain text are never touched. |
| `allowedStyles` | `[ 'font-weight', 'font-style', 'text-decoration', 'text-align' ]` | CSS properties kept. |
| `neutralStyleValues` | `[ 'normal', 'none', 'initial', 'inherit', 'auto', 'start', 'left' ]` | Values removed even from allowed properties (Google Docs writes `font-weight:normal` everywhere). |
| `allowedClasses` | `[]` | Classes kept. |
| `allowedAttributes` | `a`: href, target, rel, title · `img`: src, alt, width, height · `td`/`th`: colspan, rowspan · `ol`: start, reversed, type · `li`: value | Attributes kept, per element; `'*'` applies to all. |
| `removeElements` | `style`, `script`, `meta`, `link`, `title`, `xml`, `o:p`, `w:sdt`, `v:shapetype` | Elements removed with their content. |
| `unwrapElements` | `[ 'span', 'font' ]` | Elements replaced by their content once no attribute is left. |
| `removeEmptyParagraphs` | `false` | Remove paragraphs that hold only spaces, `&nbsp;` or `<br>` (Word's empty lines). |

Example: also keep text colours and a class of yours, and drop Word's empty lines.

```js
pasteCleanup: {
	allowedStyles: [ 'font-weight', 'font-style', 'text-decoration', 'text-align', 'color' ],
	allowedClasses: [ 'highlight' ],
	removeEmptyParagraphs: true
}
```

### With django-ckeditor-5

Add the plugin to the bundle (`static/django_ckeditor_5/src/ckeditor.js`), rebuild it, and set
the options in Django's settings: the config is passed to the editor as it is.

```python
CKEDITOR_5_CONFIGS = {
    "default": {
        # ...
        "pasteCleanup": {"removeEmptyParagraphs": True},
    },
}
```

## The paste buttons

Each button reads the system clipboard with the browser's asynchronous Clipboard API and sends
the content through the same pipeline as Ctrl+V, so `PasteFromOffice` and `PasteCleanup` apply
to "Paste from Word" too. Browsers protect the clipboard, so:

- the page must be served over **HTTPS** (or from `localhost`);
- **Chrome** and **Edge** ask the user for permission the first time;
- **Firefox** and **Safari** show a small "Paste" button to confirm, every time.

When the clipboard cannot be read (refused, plain HTTP, old browser) the editor shows a warning
that suggests Ctrl+V and Ctrl+Shift+V instead. Labels and messages are in English and Italian
(the editor's `language`); the commands `pasteFromWord` and `pastePlainText` can be run from code.

To show the labels next to the icons, as in CKEditor 4, set `pasteButtons: { withText: true }`.

## How it works

The plugin listens to `ClipboardPipeline#inputTransformation` with priority 500: after
`PasteFromOffice` (`high`) and before the pasted view is converted to the model (`normal`).
It works on the view document fragment, so General HTML Support never sees what was removed.
The functions `cleanFragment()`, `normalizeConfig()` and `detectSource()` are exported too.

## Development

```sh
npm install
npm test
```

## License

MIT
