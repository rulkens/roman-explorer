/**
 * The front matter of a hand-written program note (`content/programs/<id>.mdx`).
 * `target` is what the program pointed at in plain words; it leads the program's row and title.
 * `source` names the STScI page the note is drawn from, `sourceUrl` links it.
 */
export type ProgramNote = { target: string; source: string; sourceUrl: string };
