import styles from './ProgramSearch.module.css';

// The search box over the program list. Markup only: scripts/programSearch.ts wires it to pagefind.
function ProgramSearch() {
    return (
        <search className={styles.root} data-program-search>
            <label className={styles.label} htmlFor="program-search">
                Search programs
            </label>
            <div className={styles.field}>
                <input
                    id="program-search"
                    className={styles.input}
                    type="search"
                    placeholder="Orion, F213, 1087"
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="program-search-status"
                />
                <button className={styles.clear} type="button" data-search-clear hidden>
                    Clear search
                </button>
            </div>
            <p id="program-search-status" className={styles.status} role="status" />
        </search>
    );
}

export default ProgramSearch;
