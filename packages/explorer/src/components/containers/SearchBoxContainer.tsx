import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { searchEdited, searchSubmitted } from '../../store/search/searchSlice';
import SearchBox from '../SearchBox/SearchBox';

function SearchBoxContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const status = useAppSelector((state) => state.search.status);
    return (
        <SearchBox
            status={status}
            onSubmit={(name) => dispatch(searchSubmitted({ name }))}
            onEdit={() => dispatch(searchEdited())}
        />
    );
}

export default SearchBoxContainer;
