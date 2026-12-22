import { CATEGORIES } from '../lib/text';
import { useAppDispatch, useAppSelector } from '../store';
import { setCategory, setSearch, setSort, type FiltersState, type SortOption } from '../store/filtersSlice';
import { selectFilters } from '../store/selectors';

const SORTS: Record<SortOption, string> = {
  relevance: 'Ordem da oficina', 'price-asc': 'Menor preço', 'price-desc': 'Maior preço', name: 'Nome', rating: 'Mais bem avaliadas',
};
const GROUPS = [['all', 'Tudo'], ...Object.entries(CATEGORIES)] as Array<[FiltersState['category'], string]>;

export function Filters() {
  const dispatch = useAppDispatch();
  const { search, category, sort } = useAppSelector(selectFilters);
  return (
    <div className="filters" role="search">
      <fieldset className="seletor filters__groups">
        <legend className="so-leitor">Grupo de peças</legend>
        {GROUPS.map(([value, label]) => (
          <label key={value}><input type="radio" name="group" checked={category === value} onChange={() => dispatch(setCategory(value))} /><span>{label}</span></label>
        ))}
      </fieldset>
      <div className="filters__row">
        <label className="filters__search">
          <span className="so-leitor">Buscar peças</span>
          <input type="search" placeholder="Buscar peça" value={search} onChange={(event) => dispatch(setSearch(event.target.value))} />
        </label>
        <label className="filters__sort">
          <span className="so-leitor">Ordenar por</span>
          <select value={sort} onChange={(event) => dispatch(setSort(event.target.value as SortOption))}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}
