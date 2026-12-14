/** Where the programs site reads its generated records; hand-written `<id>.mdx` notes sit beside them. */
export const PROGRAMS_DIR = new URL('../../website/content/programs/', import.meta.url);
/** Only these files are the script's; it never touches the notes. */
export const PROGRAM_FILE_EXTENSION = '.json';
