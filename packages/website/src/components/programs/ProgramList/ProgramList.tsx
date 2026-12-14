import type { ProgramListing } from '../../../@types/programs/ProgramListing';
import ProgramRow from '../ProgramRow/ProgramRow';
import styles from './ProgramList.module.css';

/**
 * The programs with sky images, one row each, in the order given. The columns are shared through
 * subgrid, so each row's dates and areas line up.
 */
export type ProgramListProps = { listings: readonly ProgramListing[] };

function ProgramList({ listings }: ProgramListProps) {
    return (
        <ol className={styles.root} aria-label="Programs with sky images">
            {listings.map((listing) => (
                <ProgramRow key={listing.program.id} listing={listing} />
            ))}
        </ol>
    );
}

export default ProgramList;
