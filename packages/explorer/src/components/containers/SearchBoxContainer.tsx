import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/@global/hooks';
import { searchEdited, searchSubmitted } from '../../store/search/actions';
import SearchBox from '../SearchBox/SearchBox';
import { selectSearchStatus } from '../../store/search/selectors';

function SearchBoxContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const status = useAppSelector(selectSearchStatus);
    return (
        <SearchBox
            status={status}
            onSubmit={(name) => dispatch(searchSubmitted({ name }))}
            onEdit={() => dispatch(searchEdited())}
        />
    );
}

export default SearchBoxContainer;
