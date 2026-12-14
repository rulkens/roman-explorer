/** getDirectoryHandle without create: no entry of that name. */
export const ENTRY_MISSING = 'NotFoundError';
/** getDirectoryHandle on a name a file holds. */
export const ENTRY_IS_FILE = 'TypeMismatchError';

export const PSB_FILE_TYPE = {
    description: 'Photoshop large document',
    accept: { 'image/vnd.adobe.photoshop': ['.psb'] },
};
