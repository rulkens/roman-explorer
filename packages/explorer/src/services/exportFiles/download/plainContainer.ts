import type { DownloadContainer } from '../@types/DownloadContainer';
import type { DownloadFile } from '../@types/DownloadFile';

/** The download is the export's one file itself (a PSB), sized at open as a picked file is. */
export function plainContainer(file: DownloadFile): DownloadContainer {
    return {
        async open(_name, size) {
            await file.truncate(size);
            return { writeAt: (offset, bytes) => file.write(offset, bytes) };
        },
        finish: async () => {},
    };
}
