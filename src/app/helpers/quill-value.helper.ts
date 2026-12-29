import type Quill from 'quill';

/** Values ngx-quill 26 treats as an empty editor (QuillEditorBase.isEmptyValue). */
const EMPTY_EDITOR_HTML = ['<p></p>', '<div></div>', '<p><br></p>', '<div><br></div>'];

/**
 * Value getter for `quill-editor` (`[valueGetter]`) that preserves the HTML format
 * emitted by Quill 1.
 *
 * ngx-quill 26 reads the value with `quill.getSemanticHTML()`. In Quill 2.0.3 that
 * method writes spaces as `&nbsp;` and empty lines as `<p></p>`, whereas Quill 1
 * emitted plain spaces and `<p><br></p>`.
 */
export function quillHtmlValueGetter(quill: Quill): string | null {
  const html = quill.getSemanticHTML();
  if (EMPTY_EDITOR_HTML.includes(html)) {
    return null;
  }
  return html.replace(/&nbsp;/g, ' ').replace(/<p><\/p>/g, '<p><br></p>');
}
