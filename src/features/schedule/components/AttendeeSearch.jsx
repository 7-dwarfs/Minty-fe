import { useCallback, useEffect, useRef, useState } from 'react';
import Dropdown from '@/shared/components/Dropdown';
import SearchField from '@/shared/components/SearchField';
import { searchInvitees } from '../api/inviteeApi.js';
import styles from './AttendeeSearch.module.css';

// 참여자 검색(DESIGN.md search LG + dropdown-search). 장소 검색(PlaceSearch)과 같은 방식이다.
// 검색은 돋보기·Enter를 눌렀을 때만 하고, 결과 목록은 입력칸 아래 8에 띄운다. 바깥을 누르거나 Esc를 누르면 닫는다.
// 여러 명을 이어서 고를 수 있게 항목을 눌러도 목록을 닫지 않는다. 고른 사람을 다시 누르면 뺀다.
// selectedIds: 이미 고른 참여자 id · isFull: 최대 인원이 찼는지(찼으면 새로 추가하지 않는다)
// onAdd(attendee)·onRemove(id): 참여자({ id, name })를 더하거나 뺀다
export default function AttendeeSearch({ selectedIds, isFull, onAdd, onRemove, error }) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [searchError, setSearchError] = useState('');
  const containerRef = useRef(null);
  const latestRequestRef = useRef(0);

  const closeSearch = useCallback(() => {
    latestRequestRef.current += 1;
    setResult(null);
    setSearchError('');
  }, []);

  useEffect(() => () => { latestRequestRef.current += 1; }, []);

  useEffect(() => {
    if (!result) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) closeSearch();
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') closeSearch();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [result, closeSearch]);

  async function handleSearch(value) {
    const keyword = value.trim();
    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;
    setSearchError('');

    if (keyword === '') {
      setResult(null);
      return;
    }

    setResult({ keyword, items: [], loading: true });
    let invitees;
    try {
      invitees = await searchInvitees(keyword);
    } catch {
      if (latestRequestRef.current === requestId) {
        setResult(null);
        setSearchError('참여자를 검색하지 못했습니다. 잠시 후 다시 검색해 주세요.');
      }
      return;
    }
    // 앞선 검색의 응답이 늦게 와서 최근 결과를 덮지 않게 한다.
    if (latestRequestRef.current !== requestId) return;
    // 공통 Dropdown 참여자 항목 모양({ id, name, email, avatarSrc })으로 바꾼다.
    const items = invitees.map((invitee) => ({
      id: invitee.memberId,
      name: invitee.name,
      email: invitee.email,
      avatarSrc: invitee.profileImageUrl ?? undefined,
    }));
    setResult({ keyword, items });
  }

  function handleSelect(item) {
    if (selectedIds.includes(item.id)) {
      onRemove(item.id);
      return;
    }
    if (isFull) return;
    onAdd({ id: item.id, name: item.name });
  }

  function handleClear() {
    setQuery('');
    closeSearch();
  }

  return (
    <div ref={containerRef} className={styles.container}>
      <SearchField
        label="참여자 검색"
        size="lg"
        placeholder="참여자를 선택해 주세요"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          closeSearch();
        }}
        onSearch={handleSearch}
        onClear={handleClear}
        error={searchError || error}
      />
      {result && (
        <div className={styles.dropdown}>
          <Dropdown
            type="participant"
            caption={result.loading
              ? `'${result.keyword}' 검색 중…`
              : `'${result.keyword}' 검색 결과 ${result.items.length}명`}
            items={result.items}
            selectedIds={selectedIds}
            onSelect={handleSelect}
            label="참여자 검색 결과"
          />
        </div>
      )}
    </div>
  );
}
